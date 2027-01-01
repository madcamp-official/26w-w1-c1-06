import { Link } from "react-router";
import { getStatusText, toPercents } from "@/lib/trial";
import type { CaseCard } from "@/lib/types";
import { CategoryChip } from "./chip";
import { VoteBar } from "./jury-bar";
import { SmallStamp } from "./stamp";

// 고민 하나를 보여 주는 카드입니다. 누르면 상세 화면으로 갑니다.
// showResult: 끝난 재판의 판결과 비율, 내 사건 표시까지 보여 줍니다. (고민 목록)
function ConcernCard({
  concern,
  now,
  showResult,
}: {
  concern: CaseCard;
  now: number;
  showResult: boolean;
}) {
  const { status, votes, voteCount } = concern;

  return (
    <Link
      to={`/concerns/${concern.id}`}
      className={`flex flex-col justify-between gap-3 rounded-[18px] border border-line bg-white px-[22px] py-5 hover:border-line-strong ${showResult ? "min-h-[216px]" : "min-h-[190px]"}`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex min-h-[33px] items-center justify-between gap-2.5">
          <CategoryChip category={concern.category} />
          {showResult && (
            <span className="flex items-center gap-2.5 text-[15px] leading-6 text-ink-soft">
              {concern.isMine && "내 사건"}
              {status === "DEFERRED" && <SmallStamp>판결 유예</SmallStamp>}
              {status === "OPEN" && concern.voted && (
                <SmallStamp>투표 완료</SmallStamp>
              )}
            </span>
          )}
        </div>
        <h3 className="text-[19px] leading-7 font-bold">{concern.title}</h3>
      </div>

      {showResult && votes ? (
        voteCount === 0 ? (
          <p className="text-[15px] leading-6 text-ink-soft">
            참여한 배심원이 없어 판결을 미뤘어요.
          </p>
        ) : (
          <div className="flex flex-col gap-2 text-[15px] leading-6">
            <p className="font-bold">
              {status === "DEFERRED" ? "의견 갈림" : `판결: ${concern.decision}`}
            </p>
            <VoteBar votes={votes} />
            <Percents percents={toPercents(votes)} />
            <p className="text-ink-soft">{voteCount}명 참여</p>
          </div>
        )
      ) : (
        <div className="flex justify-between gap-2 text-[15px] leading-6 font-bold">
          <span>
            {status === "OPEN" && voteCount === 0
              ? "아직 0명"
              : `${voteCount}명 참여`}
          </span>
          <span className="text-stamp">{getStatusText(concern, now)}</span>
        </div>
      )}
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
    <div className="grid gap-x-[19px] gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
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
    <p className="rounded-2xl bg-surface px-5 py-[30px] text-center leading-[27px] text-ink-soft">
      {children}
    </p>
  );
}
