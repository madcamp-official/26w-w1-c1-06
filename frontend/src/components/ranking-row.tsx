import { Link } from "react-router";
import { getStatusText } from "@/lib/trial";
import type { CaseCard } from "@/lib/types";
import { CategoryChip } from "./chip";

// 홈의 TOP 10에서 4위부터 보여 주는 한 줄입니다.
export function RankingRow({
  rank,
  concern,
  now,
}: {
  rank: number;
  concern: CaseCard;
  now: number;
}) {
  return (
    <li className="border-b-2 border-ink">
      <Link
        to={`/concerns/${concern.id}`}
        className="flex items-center gap-3 px-1.5 py-2.5 hover:bg-surface sm:gap-4"
      >
        <span
          className="w-9 shrink-0 font-title text-[28px] leading-[34px]"
        >
          {rank}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block leading-[27px] font-bold">
            {concern.title}
          </span>
          <span className="block text-sm leading-[22px] text-ink-soft">
            {getStatusText(concern, now)} · 댓글 {concern.commentCount}
          </span>
        </span>
        <span className="hidden sm:block">
          <CategoryChip category={concern.category} />
        </span>
        <span className="shrink-0 text-right leading-[27px] font-bold sm:w-[110px]">
          {concern.voteCount}명 참여
        </span>
      </Link>
    </li>
  );
}
