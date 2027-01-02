import { useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { CategoryChip } from "@/components/chip";
import { CommentItem } from "@/components/comment-section";
import { JudgeCard } from "@/components/judge-card";
import { JuryBar } from "@/components/jury-bar";
import { PageMain, PageTitle } from "@/components/page-main";
import { Stamp } from "@/components/stamp";
import { ChoiceFields, SelectedChoice } from "@/components/vote-form";
import { voteKeys } from "@/lib/trial";
import type { Choice } from "@/lib/types";

// 예시 고민입니다. 서버를 쓰지 않고, 여기서 한 투표는 저장하지 않습니다.
const example = {
  category: "WORK" as const,
  title: "잠수 탄 팀원, 발표 자료에서 이름 빼도 되나요?",
  body: "4명이서 하는 팀플인데 한 명이 2주째 답이 없어요. 어제 갑자기 “집에 일이 있었다”고 연락이 왔습니다. 발표는 모레고, 그 친구 몫은 저희가 다 했어요.",
  optionA: "이름을 뺀다",
  optionB: "이름을 남긴다",
  verdictA:
    "이름은 기여의 기록이에요. 남은 세 명이 2주 동안 그 몫을 대신했어요.",
  verdictB:
    "집안일은 미리 말하기 어려울 때가 있어요. 아직 이틀이 남았으니 발표나 질의응답을 맡겨 보세요.",
  votes: { a: 6, b: 3, neither: 2 },
  comments: [
    {
      nickname: "익명의 수달",
      choice: "A" as const,
      body: "빼는 건 맞는데 본인에게 먼저 말해야 뒷말이 없어요.",
    },
    {
      nickname: "익명의 두루미",
      choice: "B" as const,
      body: "모레 발표면 질의응답이라도 맡겨 보세요.",
    },
    {
      nickname: "익명의 고슴도치",
      choice: "NEITHER" as const,
      body: "이름은 남기고 각자 한 일을 적어요.",
    },
  ],
};

const steps = [
  {
    name: "고민 접수",
    description: "이름 대신 상황만 들려주세요. 익명으로 재판이 열려요.",
    story:
      "“누가 나쁜가”보다 “어느 쪽 말이 더 납득되나”를 묻기로 했어요. 그래야 고민한 사람도, 읽는 사람도 마음이 편하니까요.",
  },
  {
    name: "A/B 나누기",
    description:
      "고민을 두 갈래로 나누면 어느 쪽에 공감하는지 쉽게 고를 수 있어요.",
    story: "A와 B는 직접 써도 되고, 비워 두면 AI가 초안을 채워드려요.",
  },
  {
    name: "재판관 판결문",
    description:
      "두 재판관이 A와 B를 한쪽씩 맡아 이야기해요. 양쪽 말을 모두 들어보세요.",
    story:
      "재판관은 가치관이 이름이에요. 한책임은 책임을, 유사정은 사정을 먼저 봐요.",
  },
  {
    name: "투표",
    description:
      "먼저 내 생각대로 골라보세요. 투표하면 다른 배심원들의 선택이 공개돼요.",
    story:
      "“둘 다 아니다”도 있어요. 더 좋은 답은 배심원석에서 나올 수 있으니까요.",
  },
  {
    name: "결과 공개",
    description:
      "다른 배심원들은 어떻게 생각했을까요? 댓글로 이야기를 나눠보세요.",
    story:
      "내 생각에 먼저 집중할 수 있게, 결과는 투표한 다음에 열리도록 했어요.",
  },
  {
    name: "최종 판결",
    description: "배심원의 표로 최종 판결이 결정돼요.",
    story:
      "24시간 뒤에 표를 집계해요. 0표면 12시간 한 번, 동점이면 공개 후 최대 72시간까지 12시간씩 연장해요.",
  },
];
const VOTE_STEP = 3;
const LAST_STEP = steps.length - 1;

// 모의 재판 화면 (주소: /mock)
export function MockTrialPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [opinion, setOpinion] = useState("");
  const [hasVoted, setHasVoted] = useState(false);

  const step = steps[stepIndex];
  // 투표하기 전에는 결과로 넘어갈 수 없습니다.
  const canOpen = (index: number) => hasVoted || index <= VOTE_STEP;

  function restart() {
    setStepIndex(0);
    setChoice(null);
    setOpinion("");
    setHasVoted(false);
  }

  return (
    <PageMain>
      <PageTitle>모의 재판</PageTitle>
      <p className="my-2 leading-[27px] text-ink-soft md:my-3">
        예시 사건 하나로 배심원이 되어 보세요. 로그인 없이 바로 할 수 있어요.
      </p>

      <ol className="grid grid-cols-6 gap-1.5">
        {steps.map(({ name }, index) => (
          <li key={name}>
            <button
              type="button"
              aria-label={`${index + 1}단계 ${name}`}
              aria-current={index === stepIndex ? "step" : undefined}
              disabled={!canOpen(index)}
              onClick={() => setStepIndex(index)}
              className={`min-h-[52px] w-full border-t-8 pt-1.5 text-left text-[15px] leading-5 ${getStepStyle(index, stepIndex)}`}
            >
              {/* 좁은 화면에서는 지금 단계의 이름만 보입니다. */}
              <span
                className={
                  index === stepIndex
                    ? "text-[13px] sm:text-[15px]"
                    : "hidden sm:inline"
                }
              >
                {name}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-12 lg:gap-16">
        <section className="rounded-[14px] border-3 border-ink bg-white p-[18px] shadow-card sm:p-6 md:min-h-[360px]">
          {stepIndex === 0 && <ConcernStep />}
          {stepIndex === 1 && <OptionsStep />}
          {stepIndex === 2 && <VerdictsStep />}
          {stepIndex === VOTE_STEP && (
            <VoteStep
              choice={choice}
              onChoice={setChoice}
              opinion={opinion}
              onOpinion={setOpinion}
              hasVoted={hasVoted}
              onVote={() => setHasVoted(true)}
            />
          )}
          {stepIndex === 4 && choice && (
            <ResultStep choice={choice} />
          )}
          {stepIndex === LAST_STEP && choice && (
            <DecisionStep choice={choice} opinion={opinion.trim()} />
          )}
        </section>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4" aria-live="polite">
            <h2 className="font-title text-[32px] leading-10">{step.name}</h2>
            <p className="text-lg leading-[30px]">{step.description}</p>
          </div>
          <div className="rounded-[14px] border-3 border-ink bg-surface p-[22px] text-[15px] leading-6">
            <h3 className="font-bold">알고 보면 더 재밌어요</h3>
            <p className="mt-2">{step.story}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {stepIndex > 0 && (
              <Button
                variant="light"
                className="min-w-[120px]"
                onClick={() => setStepIndex(stepIndex - 1)}
              >
                이전
              </Button>
            )}
            {stepIndex < LAST_STEP ? (
              <Button
                className="min-w-[120px]"
                disabled={!canOpen(stepIndex + 1)}
                onClick={() => setStepIndex(stepIndex + 1)}
              >
                {canOpen(stepIndex + 1) ? "다음" : "먼저 투표해 보세요"}
              </Button>
            ) : (
              <Button variant="light" onClick={restart}>
                처음부터 다시
              </Button>
            )}
          </div>
        </div>
      </div>
    </PageMain>
  );
}

function getStepStyle(index: number, current: number): string {
  if (index === current) return "border-stamp font-bold";
  if (index < current) return "border-ink font-medium";
  return "border-disabled font-medium text-ink-soft";
}

function ConcernStep() {
  return (
    <div className="flex flex-col items-start gap-3">
      <CategoryChip category={example.category} />
      <h3 className="font-title text-[32px] leading-10">{example.title}</h3>
      <p className="leading-[27px]">{example.body}</p>
    </div>
  );
}

function OptionsStep() {
  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-[15px] leading-6 text-ink-soft">{example.title}</p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="rounded-[10px] border-3 border-ink bg-side-a-soft p-[18px] font-bold">
          <p className="text-[15px] leading-6">선택지 A</p>
          <p className="text-[19px] leading-7">{example.optionA}</p>
        </div>
        <div className="rounded-[10px] border-3 border-ink bg-side-b-soft p-[18px] font-bold">
          <p className="text-[15px] leading-6">선택지 B</p>
          <p className="text-[19px] leading-7">{example.optionB}</p>
        </div>
      </div>
    </div>
  );
}

function VerdictsStep() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <JudgeCard side="A" option={example.optionA} opinion={example.verdictA} />
      <JudgeCard side="B" option={example.optionB} opinion={example.verdictB} />
    </div>
  );
}

function VoteStep({
  choice,
  onChoice,
  opinion,
  onOpinion,
  hasVoted,
  onVote,
}: {
  choice: Choice | null;
  onChoice: (choice: Choice) => void;
  opinion: string;
  onOpinion: (opinion: string) => void;
  hasVoted: boolean;
  onVote: () => void;
}) {
  if (hasVoted && choice) {
    return (
      <div className="flex flex-col items-center gap-7 py-10">
        <Stamp>투표완료</Stamp>
        <div className="w-full max-w-[360px]">
          <SelectedChoice
            options={example}
            choice={choice}
            opinion={opinion.trim()}
          />
        </div>
      </div>
    );
  }

  const needsOpinion = choice === "NEITHER" && opinion.trim() === "";
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onVote();
      }}
    >
      <ChoiceFields
        title="어느 쪽 말이 더 납득돼요?"
        options={example}
        choice={choice}
        onChoice={onChoice}
        opinion={opinion}
        onOpinion={onOpinion}
      />
      <Button type="submit" disabled={!choice || needsOpinion}>
        {!choice
          ? "하나를 골라 주세요"
          : needsOpinion
            ? "의견을 적어 주세요"
            : "투표하기"}
      </Button>
    </form>
  );
}

// 내 표까지 더한 결과
function countWithMine(choice: Choice) {
  const key = voteKeys[choice];
  const votes = { ...example.votes, [key]: example.votes[key] + 1 };
  return { votes, total: votes.a + votes.b + votes.neither };
}

function ResultStep({ choice }: { choice: Choice }) {
  const { votes, total } = countWithMine(choice);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-title text-[28px] leading-9">
        배심원 {total}명의 선택
      </h3>
      <JuryBar votes={votes} />
      <ul>
        {example.comments.map((comment) => (
          <CommentItem key={comment.nickname} comment={comment} />
        ))}
      </ul>
    </div>
  );
}

// 예시 재판은 언제나 A로 끝나므로, A를 고르고 쓴 의견만 판결에 함께 나옵니다.
function DecisionStep({ choice, opinion }: { choice: Choice; opinion: string }) {
  const { votes, total } = countWithMine(choice);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-[14px] border-3 border-ink px-6 py-[26px]">
        <div className="flex flex-col gap-1.5">
          <p className="text-[15px] leading-6 font-bold text-stamp">
            배심원 최종 결정
          </p>
          <p className="font-title text-[32px] leading-10">{example.optionA}</p>
          <p className="leading-[27px]">
            배심원 {total}명 중 {votes.a}명이 A를 골랐어요.
          </p>
          {choice === "A" && opinion && (
            <div className="leading-[27px]">
              <p>배심원이 낸 의견:</p>
              <p>“{opinion}”</p>
            </div>
          )}
        </div>
        <Stamp>판결완료</Stamp>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink to="/concerns">진짜 고민에 투표하러 가기</ButtonLink>
        <ButtonLink to="/concerns/new" variant="light">
          고민 접수하기
        </ButtonLink>
      </div>
    </div>
  );
}
