import { Link, useLocation } from "react-router";
import { categoryColors } from "@/lib/category-colors";
import { getStatusText, toPercents } from "@/lib/trial";
import { categoryLabels, type CaseCard } from "@/lib/types";
import { Chip } from "./chip";
import { Stamp } from "./stamp";
import { VoteBar } from "./jury-bar";

// 상세 화면의 "고민 목록"이 보던 목록으로 돌아가도록 링크에 함께 넘깁니다.
export type ListState = { listPath: string };

// 고민 하나를 보여 주는 서류철 모양 카드입니다. 누르면 상세 화면으로 갑니다.
// rank: 오른쪽 위에 순위를 크게 보여 줍니다. (홈의 TOP 3)
// showResult: 끝난 재판의 판결과 비율, 내 사건 표시까지 보여 줍니다. (고민 목록)
export function ConcernCard({
  concern,
  now,
  rank,
  showResult = false,
}: {
  concern: CaseCard;
  now: number;
  rank?: number;
  showResult?: boolean;
}) {
  const { status, votes, voteCount } = concern;
  const hasStamp = showResult && (status !== "OPEN" || concern.voted);
  const { pathname, search } = useLocation();
  const metadata = [
    (!showResult || status === "OPEN") && getStatusText(concern, now),
    pathname !== "/my" && `댓글 ${concern.commentCount}`,
  ].filter(Boolean).join(" · ");
  const listState: ListState | undefined =
    pathname === "/concerns" || pathname === "/my"
      ? { listPath: pathname + search }
      : undefined;

  return (
    <Link
      to={`/concerns/${concern.id}`}
      state={listState}
      className="group relative flex h-full flex-col"
    >
      <span
        className={`relative z-10 -mb-[3px] self-start rounded-t-[10px] border-3 border-b-0 border-ink px-4 pt-0.5 pb-1 text-sm leading-6 font-bold ${categoryColors[concern.category]}`}
      >
        {categoryLabels[concern.category]}
      </span>
      {rank && (
        <span className="absolute top-1 right-4 z-10 font-title text-[56px] leading-[56px] text-stamp [-webkit-text-stroke:8px_white] [paint-order:stroke_fill]">
          {rank}
        </span>
      )}
      {hasStamp && status === "OPEN" && (
        <span className="absolute top-5 right-5 z-10">
          <Stamp compact>투표완료</Stamp>
        </span>
      )}
      {hasStamp && status !== "OPEN" && (
        <span className="case-stamp absolute top-5 right-5 z-10 -rotate-9 rounded-[5px] border-3 border-current bg-white px-3 py-1.5 font-stamp text-xl leading-7 font-extrabold tracking-wide whitespace-nowrap">
          {getStatusText(concern, now)}
        </span>
      )}

      <div className={`flex min-h-[196px] flex-1 flex-col justify-between gap-4 rounded-[14px] rounded-tl-none border-3 border-ink bg-white px-[22px] pb-4 shadow-card group-hover:bg-surface ${hasStamp ? "pt-12" : "pt-6"}`}>
        <div className="flex flex-col gap-2">
          <h3 className="text-xl leading-[29px] font-bold">{concern.title}</h3>
          <div className="flex flex-wrap items-center gap-2 text-[15px] leading-6 text-ink-soft">
            {showResult && concern.isMine && <Chip className="bg-white text-ink">내 사건</Chip>}
            <span>{metadata}</span>
          </div>
        </div>

        {showResult && votes && voteCount > 0 && (
          <div className="flex flex-col gap-2 text-[15px] leading-6">
            <p className="font-bold">
              {status === "DEFERRED" ? "의견 갈림" : `판결: ${concern.decision}`}
            </p>
            <VoteBar votes={votes} />
            <Percents percents={toPercents(votes)} />
          </div>
        )}
        {showResult && votes && voteCount === 0 ? (
          <p className="text-[15px] leading-6 text-ink-soft">
            참여한 배심원이 없어 판결하지 못했어요.
          </p>
        ) : (
          <p className="leading-[27px]">
            배심원 <b>{voteCount === 0 ? "아직 0명" : `${voteCount}명`}</b>
          </p>
        )}
      </div>
    </Link>
  );
}

function Percents({ percents }: { percents: ReturnType<typeof toPercents> }) {
  return (
    <p className="flex justify-between gap-2 text-sm leading-[21px] font-bold">
      <span className="text-side-a-text">A {percents.A}%</span>
      <span className="text-ink-soft">둘 다 아니다 {percents.NEITHER}%</span>
      <span className="text-side-b-text">B {percents.B}%</span>
    </p>
  );
}

export function ConcernCardGrid({
  concerns,
  now,
  emptyText,
  showResult = false,
}: {
  concerns: CaseCard[];
  now: number;
  emptyText: string;
  showResult?: boolean;
}) {
  if (concerns.length === 0) return <EmptyText>{emptyText}</EmptyText>;
  return (
    <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {concerns.map((concern) => (
        <ConcernCard
          key={concern.id}
          concern={concern}
          now={now}
          showResult={showResult}
        />
      ))}
    </div>
  );
}

export function EmptyText({ children }: { children: string }) {
  return (
    <p className="rounded-[14px] border-3 border-dashed border-ink px-5 py-[30px] text-center leading-[27px] text-ink-soft">
      {children}
    </p>
  );
}
