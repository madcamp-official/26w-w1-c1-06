import { Link } from "react-router";
import type { Concern } from "@/lib/concerns";
import { useStore } from "@/lib/store";
import { countVotes, getOption, getStatus, getWinner } from "@/lib/trial";
import { ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { CommentSection } from "./comment-section";
import { JudgeCard } from "./judge-card";
import { JuryPanel } from "./jury-panel";
import { NoticeCard } from "./notice-card";
import { PageMain, PageTitle } from "./page-main";
import { PageStatus } from "./page-status";
import { Stamp } from "./stamp";

export function ConcernDetail({ id }: { id: number }) {
  const store = useStore();
  if (store.status !== "ready") return <PageStatus status={store.status} />;

  const found = store.concerns.find((concern) => concern.id === id);
  if (!found) {
    return (
      <PageMain>
        <div className="mx-auto w-full max-w-[440px]">
          <NoticeCard
            title="고민을 찾을 수 없어요"
            description="주소가 바뀌었거나 없는 고민이에요."
          >
            <ButtonLink to="/concerns">고민 목록으로 가기</ButtonLink>
          </NoticeCard>
        </div>
      </PageMain>
    );
  }

  const { now, isLoggedIn } = store;
  // 로그인 전에는 누구의 고민인지, 무엇에 투표했는지 알 수 없습니다.
  const concern = isLoggedIn
    ? found
    : { ...found, isMine: false, myVote: null };
  const status = getStatus(concern, now);

  return (
    <PageMain>
      <div className="grid gap-x-9 gap-y-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
        <article className="flex min-w-0 flex-col gap-4">
          <Link
            to={status === "open" ? "/concerns" : "/concerns?tab=ended"}
            className="self-start leading-[27px] font-medium text-ink-soft hover:text-ink"
          >
            ← 고민 목록
          </Link>
          <div className="flex items-center gap-3">
            <CategoryChip category={concern.category} />
            <span className="text-[15px] leading-6 text-ink-soft">
              {concern.caseNumber} · {concern.authorName}
            </span>
          </div>
          <div className="text-balance">
            <PageTitle>{concern.title}</PageTitle>
          </div>
          <p className="leading-[27px] whitespace-pre-line">{concern.body}</p>

          {status === "decided" && <FinalDecision concern={concern} />}

          <h2 className="pt-2 text-2xl leading-[34px] font-bold">
            두 재판관의 판결
          </h2>
          <div className="grid gap-[18px] sm:grid-cols-2">
            <JudgeCard
              side="A"
              option={concern.optionA}
              opinion={concern.judgeA}
            />
            <JudgeCard
              side="B"
              option={concern.optionB}
              opinion={concern.judgeB}
            />
          </div>
        </article>

        <aside className="lg:row-span-2">
          <JuryPanel concern={concern} now={now} isLoggedIn={isLoggedIn} />
        </aside>

        <CommentSection
          concern={concern}
          isOpen={status === "open"}
          isLoggedIn={isLoggedIn}
        />
      </div>
    </PageMain>
  );
}

function FinalDecision({ concern }: { concern: Concern }) {
  const winner = getWinner(concern);
  if (!winner) return null;

  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-[20px] border-2 border-stamp px-6 py-[26px]">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[15px] leading-6 font-bold text-stamp">
          배심원 최종 결정
        </h2>
        <p className="text-2xl leading-[34px] font-bold">
          {getOption(concern, winner)}
        </p>
        <p className="leading-[27px]">
          배심원 {countVotes(concern)}명 중 {concern.votes[winner]}명이{" "}
          {winner === "NEITHER" ? "둘 다 아니다를" : `${winner}를`} 골랐어요.
        </p>
      </div>
      <Stamp>판결완료</Stamp>
    </section>
  );
}
