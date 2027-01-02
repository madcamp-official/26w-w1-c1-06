import { getStatusText, isClosing } from "@/lib/trial";
import type { CaseCard } from "@/lib/types";
import { ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { Court } from "./judge";

// 홈 맨 위의 "오늘의 고민"입니다.
export function TodayConcern({
  concern,
  now,
}: {
  concern: CaseCard;
  now: number;
}) {
  const isOpen = concern.status === "OPEN" && !isClosing(concern, now);

  return (
    <Court>
      <section className="relative rounded-[16px] border-4 border-ink bg-white px-6 pt-10 pb-6 shadow-hero sm:px-8">
        <p className="absolute -top-[22px] left-7 -rotate-2 border-4 border-ink bg-stamp px-5 py-1 font-title text-2xl leading-8 text-white">
          오늘의 고민
        </p>
        {/* 제목의 첫 줄만 카테고리 옆에서 줄이 바뀝니다. */}
        <div className="float-right -mt-4 ml-3">
          <CategoryChip category={concern.category} />
        </div>
        <h1 className="font-title text-[34px] leading-[44px] sm:text-[42px] sm:leading-[52px]">
          {concern.title}
        </h1>
        <p className="mt-4 line-clamp-4 leading-7">
          {getFirstSentences(concern.body)}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t-3 border-dashed border-ink pt-4">
          <div>
            <p className="text-lg leading-7 font-bold">
              배심원 {concern.voteCount}명 참여{isOpen && " 중"}
            </p>
            <p className="text-[15px] leading-6 font-medium text-ink-soft">
              {getStatusText(concern, now)}
            </p>
          </div>
          <ButtonLink to={`/concerns/${concern.id}`}>
            {isOpen && !concern.voted ? "투표하러 가기" : "결과 보러 가기"}
          </ButtonLink>
        </div>
      </section>
    </Court>
  );
}

// 고민의 앞 두 문장만 보여 줍니다.
function getFirstSentences(body: string): string {
  const match = body.match(/^.+?[.?!](\s.+?[.?!])?(?=\s|$)/);
  return match ? match[0] : body;
}
