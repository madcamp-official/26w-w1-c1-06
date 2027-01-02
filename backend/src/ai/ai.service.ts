import { Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import type { caseCategory } from '../db/schema.js';
import { AiBlockedError, GeminiService } from './gemini.service.js';
import {
  decisionPrompt,
  decisionSchema,
  optionsPrompt,
  optionsSchema,
  reviewPrompt,
  reviewSchema,
  verdictsPrompt,
  verdictsSchema,
  writtenReviewSchema,
} from './prompts.js';

export type Category = (typeof caseCategory.enumValues)[number];

const categoryNames: Record<Category, string> = {
  LOVE: '연애',
  FRIEND: '친구',
  WORK: '일(팀플)',
  FAMILY: '가족',
};

export const rejectReasons = [
  'PROHIBITED',
  'PERSONAL_INFO',
  'CANNOT_SPLIT',
] as const;
type RejectReason = (typeof rejectReasons)[number];

type Concern = {
  category: Category;
  title: string;
  body: string;
  optionA: string | null;
  optionB: string | null;
};
type ConcernWithOptions = Concern & { optionA: string; optionB: string };

// 통과하지 못한 고민
export type Stopped =
  { outcome: 'REJECTED'; reason: RejectReason } | { outcome: 'CRISIS' };

export type Review =
  | { outcome: 'READY'; optionA: string; optionB: string }
  | { outcome: 'NEED_MORE' }
  | Stopped;

const MAX_OPTION_LENGTH = 40; // 새 판결도 같습니다.
// 전화번호, 이메일, 주민등록번호
const personalInfo =
  /01\d[-.\s]?\d{3,4}[-.\s]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+|\d{6}[-\s]?[1-4]\d{6}/;

// AI에게 묻고, 받은 답이 우리 규칙에 맞는지 확인합니다.
@Injectable()
export class AiService {
  constructor(private readonly gemini: GeminiService) {}

  // AI-1: 고민을 검사하고, 비어 있는 선택지를 채웁니다.
  // alreadyAsked: 되묻기에 답한 뒤의 검사인지
  async review(concern: Concern, alreadyAsked: boolean): Promise<Review> {
    const { title, body, optionA, optionB } = concern;
    const problem = findProblem([title, body], optionA, optionB);
    if (problem) return problem;

    const schema = optionA || optionB ? writtenReviewSchema : reviewSchema;
    const input = { ...toInput(concern), alreadyAsked };
    const answer = await this.ask(reviewPrompt, schema, input);
    if (isUnsplit(answer)) {
      // 둘 다 직접 썼으면 AI가 비슷하다고 봐도 그대로 씁니다.
      if (optionA && optionB) return { outcome: 'READY', optionA, optionB };
      // 하나만 썼으면 나머지는 AI가 채울 몫이라, 반려하지 않고 다시 시도하게 합니다.
      if (optionA || optionB) throw new ApiError('AI_UNAVAILABLE');
      // 둘 다 비웠으면 한 번만 되묻습니다.
      return alreadyAsked
        ? { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' }
        : { outcome: 'NEED_MORE' };
    }
    const stopped = toStopped(answer);
    if (stopped) return stopped;

    // 직접 쓴 선택지는 AI가 바꿔서 돌려줘도 원문을 씁니다.
    return {
      outcome: 'READY',
      optionA: optionA ?? toOption(answer.optionA),
      optionB: optionB ?? toOption(answer.optionB),
    };
  }

  // AI-2: 글쓴이가 고친 선택지를 검사합니다. 문제가 없으면 null입니다.
  async reviewOptions(concern: ConcernWithOptions): Promise<Stopped | null> {
    const problem = findProblem([], concern.optionA, concern.optionB);
    if (problem) return problem;

    const input = toInput(concern);
    const answer = await this.ask(optionsPrompt, optionsSchema, input);
    return isUnsplit(answer) ? null : toStopped(answer);
  }

  // AI-3: 재판관 판결문 2편을 씁니다.
  async writeVerdicts(
    concern: ConcernWithOptions,
  ): Promise<{ verdictA: string; verdictB: string }> {
    const { verdictA, verdictB } = await this.ask(
      verdictsPrompt,
      verdictsSchema,
      toInput(concern),
    );
    if (!isFilled(verdictA) || !isFilled(verdictB)) {
      throw new ApiError('AI_UNAVAILABLE');
    }
    return { verdictA: verdictA.trim(), verdictB: verdictB.trim() };
  }

  // AI-4: "둘 다 아니다"를 고른 배심원의 의견을 모아 새 판결 한 줄을 씁니다. 쓸 수 없으면 null입니다.
  async writeDecision(
    concern: ConcernWithOptions,
    opinions: string[],
  ): Promise<string | null> {
    const safeOpinions = opinions.filter((text) => !personalInfo.test(text));
    if (safeOpinions.length === 0) return null;

    const { decision } = await this.ask(decisionPrompt, decisionSchema, {
      ...toInput(concern),
      opinions: safeOpinions,
    });
    return isFilled(decision) && decision.trim().length <= MAX_OPTION_LENGTH
      ? decision.trim()
      : null;
  }

  private async ask(
    prompt: string,
    schema: object,
    input: object,
  ): Promise<Record<string, unknown>> {
    try {
      return await this.gemini.generateJson(prompt, input, schema);
    } catch (error) {
      if (!(error instanceof AiBlockedError)) throw error;
      // 검사에서는 접수 불가, 판결문에서는 AI_UNAVAILABLE, 새 판결에서는 null이 됩니다.
      return { outcome: 'REJECTED', reason: 'PROHIBITED' };
    }
  }
}

// AI에 물어보지 않아도 알 수 있는 문제를 먼저 찾습니다.
// 연락처가 있는 글은 Google에 보내지 않습니다.
function findProblem(
  texts: string[],
  optionA: string | null,
  optionB: string | null,
): Stopped | null {
  if (personalInfo.test([...texts, optionA, optionB].join('\n'))) {
    return { outcome: 'REJECTED', reason: 'PERSONAL_INFO' };
  }
  if (optionA && optionA === optionB) {
    return { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' };
  }
  return null;
}

// AI가 고민을 두 선택지로 나누지 못했다고 답했는지
function isUnsplit({ outcome, reason }: Record<string, unknown>): boolean {
  return (
    outcome === 'NEED_MORE' ||
    (outcome === 'REJECTED' && reason === 'CANNOT_SPLIT')
  );
}

// READY면 null, 정해진 값이 아니면 AI_UNAVAILABLE입니다.
function toStopped(answer: Record<string, unknown>): Stopped | null {
  if (answer.outcome === 'READY') return null;
  if (answer.outcome === 'CRISIS') return { outcome: 'CRISIS' };
  const reason = rejectReasons.find((value) => value === answer.reason);
  if (answer.outcome !== 'REJECTED' || !reason) {
    throw new ApiError('AI_UNAVAILABLE');
  }
  return { outcome: 'REJECTED', reason };
}

function toOption(value: unknown): string {
  if (!isFilled(value) || value.trim().length > MAX_OPTION_LENGTH) {
    throw new ApiError('AI_UNAVAILABLE');
  }
  return value.trim();
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

// 사용자 번호나 별명은 보내지 않습니다.
function toInput({ category, title, body, optionA, optionB }: Concern) {
  return { category: categoryNames[category], title, body, optionA, optionB };
}
