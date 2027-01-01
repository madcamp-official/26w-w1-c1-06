import { Link } from "react-router";
import type { Concern } from "@/lib/concerns";
import { formatTimeLeft } from "@/lib/time";
import { countVotes } from "@/lib/trial";
import { CategoryChip } from "./chip";

// 홈의 TOP 10 한 줄입니다.
export function RankingRow({
  rank,
  concern,
  now,
}: {
  rank: number;
  concern: Concern;
  now: number;
}) {
  return (
    <li className="border-b border-line">
      <Link
        to={`/concerns/${concern.id}`}
        className="flex items-center gap-3 px-2 py-3.5 hover:bg-surface sm:gap-4"
      >
        <span
          className={`w-8 shrink-0 text-center text-2xl leading-[34px] font-bold sm:w-10 ${
            rank <= 3 ? "text-stamp" : ""
          }`}
        >
          {rank}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block leading-[27px] font-bold">
            {concern.title}
          </span>
          <span className="block text-sm leading-[22px] text-ink-soft">
            {formatTimeLeft(concern.endsAt, now)} · 댓글 {concern.commentCount}
          </span>
        </span>
        <span className="hidden sm:block">
          <CategoryChip category={concern.category} />
        </span>
        <span className="shrink-0 text-right leading-[27px] font-bold sm:w-[110px]">
          {countVotes(concern)}명 참여
        </span>
      </Link>
    </li>
  );
}
