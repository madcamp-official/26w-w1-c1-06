import { Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { AiService, type Review, type Stopped } from '../ai/ai.service.js';
import { ApiError } from '../common/api-error.js';
import { DbService } from '../db/db.service.js';
import { caseDrafts, cases, users } from '../db/schema.js';
import type {
  AnswerDraftDto,
  CreateDraftDto,
  PublishDraftDto,
} from './drafts.dto.js';

type Draft = typeof caseDrafts.$inferSelect;

// 고민을 제출하고 재판을 열기 전까지를 맡습니다.
@Injectable()
export class DraftsService {
  constructor(
    private readonly dbService: DbService,
    private readonly aiService: AiService,
  ) {}

  // 고민을 제출하고 AI 검사를 받습니다. 전에 작성하던 고민은 새 것으로 바뀝니다.
  async create(userId: number, dto: CreateDraftDto) {
    const concern = {
      category: dto.category,
      title: dto.title,
      body: dto.body,
      optionA: dto.optionA ?? null,
      optionB: dto.optionB ?? null,
    };
    const review = await this.aiService.review(concern, false);

    const draft = await this.dbService.db.transaction(async (tx) => {
      // 같은 사람이 동시에 두 번 제출해도 한 번씩 차례로 처리합니다.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      await tx.delete(caseDrafts).where(eq(caseDrafts.authorId, userId));
      if (isStopped(review)) return null;

      const [created] = await tx
        .insert(caseDrafts)
        .values({ ...concern, ...toColumns(concern, review), authorId: userId })
        .returning();
      return created;
    });
    return toResult(review, draft);
  }

  // 되묻기에 답하고 다시 검사를 받습니다.
  async answer(userId: number, draftId: number, { answer }: AnswerDraftDto) {
    const draft = await this.findMine(userId, draftId, 'NEED_MORE');
    const concern = { ...draft, body: `${draft.body}\n${answer}` };
    const review = await this.aiService.review(concern, true);
    if (isStopped(review)) {
      await this.remove(draftId);
      return review;
    }

    const [updated] = await this.dbService.db
      .update(caseDrafts)
      .set({
        body: concern.body,
        ...toColumns(draft, review),
        updatedAt: sql`now()`,
      })
      .where(
        and(eq(caseDrafts.id, draftId), eq(caseDrafts.status, 'NEED_MORE')),
      )
      .returning();
    // 검사하는 사이에 다른 창에서 먼저 답했거나 새 고민을 제출했습니다.
    if (!updated) throw new ApiError('NOT_FOUND');
    return toResult(review, updated);
  }

  // 선택지를 확정하고 재판을 엽니다. 고친 선택지가 통과하지 못하면 검사 결과를 돌려줍니다.
  async publish(
    userId: number,
    draftId: number,
    { optionA, optionB }: PublishDraftDto,
  ): Promise<{ caseId: number } | Stopped> {
    const draft = await this.findMine(userId, draftId, 'READY');
    const concern = { ...draft, optionA, optionB };
    const isAChanged = optionA !== draft.optionA;
    const isBChanged = optionB !== draft.optionB;

    if (isAChanged || isBChanged) {
      const stopped = await this.aiService.reviewOptions(concern);
      if (stopped) {
        await this.remove(draftId);
        return stopped;
      }
      // 판결문에서 실패해 다시 눌렀을 때 검사를 또 하지 않도록 저장해 둡니다.
      await this.dbService.db
        .update(caseDrafts)
        .set({
          optionA,
          optionB,
          ...(isAChanged && { optionAByAi: false }),
          ...(isBChanged && { optionBByAi: false }),
          updatedAt: sql`now()`,
        })
        .where(eq(caseDrafts.id, draftId));
    }

    const verdicts = await this.aiService.writeVerdicts(concern);

    return this.dbService.db.transaction(async (tx) => {
      // 지운 사람만 재판을 열 수 있어, 버튼을 두 번 눌러도 재판은 하나만 열립니다.
      const deleted = await tx
        .delete(caseDrafts)
        .where(eq(caseDrafts.id, draftId))
        .returning({ id: caseDrafts.id });
      if (deleted.length === 0) throw new ApiError('NOT_FOUND');

      const [created] = await tx
        .insert(cases)
        .values({
          authorId: userId,
          category: draft.category,
          title: draft.title,
          body: draft.body,
          optionA,
          optionB,
          ...verdicts,
        })
        .returning({ id: cases.id });
      return { caseId: created.id };
    });
  }

  private async findMine(
    userId: number,
    draftId: number,
    status: Draft['status'],
  ): Promise<Draft> {
    const [draft] = await this.dbService.db
      .select()
      .from(caseDrafts)
      .where(and(eq(caseDrafts.id, draftId), eq(caseDrafts.authorId, userId)));
    if (!draft) throw new ApiError('NOT_FOUND');
    if (draft.status !== status) throw new ApiError('DRAFT_STATUS');
    return draft;
  }

  private async remove(draftId: number) {
    await this.dbService.db
      .delete(caseDrafts)
      .where(eq(caseDrafts.id, draftId));
  }
}

function isStopped(review: Review): review is Stopped {
  return review.outcome === 'REJECTED' || review.outcome === 'CRISIS';
}

// 검사 결과를 case_drafts의 열로 바꿉니다. own은 글쓴이가 직접 쓴 선택지입니다.
function toColumns(
  own: { optionA: string | null; optionB: string | null },
  review: Exclude<Review, Stopped>,
) {
  if (review.outcome === 'NEED_MORE') return { status: 'NEED_MORE' as const };
  return {
    status: 'READY' as const,
    optionA: review.optionA,
    optionB: review.optionB,
    optionAByAi: own.optionA === null,
    optionBByAi: own.optionB === null,
  };
}

// API 응답 모양(docs/api-spec.md의 ReviewResult)으로 바꿉니다.
function toResult(review: Review, draft: Draft | null) {
  if (isStopped(review) || !draft) return review;
  if (review.outcome === 'NEED_MORE') {
    return { outcome: review.outcome, draftId: draft.id };
  }
  const { id, category, title, body } = draft;
  const { optionA, optionB, optionAByAi, optionBByAi } = draft;
  return {
    outcome: review.outcome,
    draft: {
      id,
      category,
      title,
      body,
      optionA,
      optionB,
      optionAByAi,
      optionBByAi,
    },
  };
}
