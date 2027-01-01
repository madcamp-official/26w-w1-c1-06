import { Link } from "react-router";
import type { Concern } from "@/lib/concerns";
import { formatTimeLeft } from "@/lib/time";
import { countVotes, getStatus } from "@/lib/trial";
import { CategoryChip } from "./chip";

// 고민 하나를 보여 주는 카드입니다. 누르면 상세 화면으로 갑니다.
export function ConcernCard({
  concern,
  now,
}: {
  concern: Concern;
  now: number;
}) {
  const voteCount = countVotes(concern);
  const isWaiting =
    getStatus(concern, now) === "open" && concern.extended && voteCount === 0;

  return (
    <Link
      to={`/concerns/${concern.id}`}
      className="flex min-h-[190px] flex-col justify-between gap-3 rounded-[18px] border border-line bg-white px-[22px] py-5 hover:border-line-strong"
    >
      <div className="flex flex-col items-start gap-3">
        <CategoryChip category={concern.category} />
        <h3 className="text-[19px] leading-7 font-bold">{concern.title}</h3>
      </div>

      <div className="flex justify-between text-[15px] leading-6 font-bold">
        <span>{isWaiting ? "아직 0명" : `${voteCount}명 참여`}</span>
        <span className="text-stamp">
          {isWaiting ? "24시간 연장" : getStatusText(concern, now)}
        </span>
      </div>
    </Link>
  );
}

function getStatusText(concern: Concern, now: number): string {
  const status = getStatus(concern, now);
  if (status === "open") return formatTimeLeft(concern.endsAt, now);
  return status === "decided" ? "판결 완료" : "판결 유예";
}

export function ConcernCardGrid({
  concerns,
  now,
  emptyText,
}: {
  concerns: Concern[];
  now: number;
  emptyText: string;
}) {
  if (concerns.length === 0) {
    return (
      <p className="rounded-2xl bg-surface px-5 py-[30px] text-center leading-[27px] text-ink-soft">
        {emptyText}
      </p>
    );
  }
  return (
    <div className="grid gap-x-[19px] gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
      {concerns.map((concern) => (
        <ConcernCard key={concern.id} concern={concern} now={now} />
      ))}
    </div>
  );
}
