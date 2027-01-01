import { judges } from "@/lib/judges";
import { getStatusText } from "@/lib/trial";
import type { CaseCard } from "@/lib/types";
import { ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { JudgeImage } from "./judge";

// 홈 맨 위의 "오늘의 고민"입니다.
export function TodayConcern({
  concern,
  now,
}: {
  concern: CaseCard;
  now: number;
}) {
  const isOpen = concern.status === "OPEN";

  return (
    <section className="bg-linear-to-r from-side-a-soft from-50% to-side-b-soft to-50%">
      <div className="mx-auto flex max-w-[1160px] items-end justify-center gap-5 px-6">
        <StandingJudge side="A" />

        <div className="my-9 flex w-full max-w-[560px] flex-col gap-3.5 rounded-[20px] bg-white px-7 py-[26px] shadow-card">
          <div className="flex items-center justify-between">
            <span className="leading-[27px] font-bold text-stamp">
              오늘의 고민
            </span>
            <CategoryChip category={concern.category} />
          </div>
          <h1 className="text-[28px] leading-[38px] font-bold tracking-[-0.03em] text-balance sm:text-[32px] sm:leading-[43px]">
            {concern.title}
          </h1>
          <p className="line-clamp-4 leading-[27px]">
            {getFirstSentences(concern.body)}
          </p>
          <hr className="border-line" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="font-bold">
              <p className="text-[19px] leading-7">
                배심원 {concern.voteCount}명 참여{isOpen && " 중"}
              </p>
              <p className="text-[15px] leading-6 text-stamp">
                {getStatusText(concern, now)}
              </p>
            </div>
            <ButtonLink to={`/concerns/${concern.id}`} className="w-40">
              {isOpen && !concern.voted ? "투표하러 가기" : "결과 보러 가기"}
            </ButtonLink>
          </div>
        </div>

        <StandingJudge side="B" />
      </div>
    </section>
  );
}

// 고민의 앞 두 문장만 보여 줍니다.
function getFirstSentences(body: string): string {
  const match = body.match(/^.+?[.?!](\s.+?[.?!])?(?=\s|$)/);
  return match ? match[0] : body;
}

// 좁은 화면에서는 숨깁니다.
function StandingJudge({ side }: { side: "A" | "B" }) {
  const judge = judges[side];

  return (
    <div className="hidden w-64 shrink-0 flex-col items-center font-bold lg:flex">
      <p className={`text-[15px] leading-6 ${judge.textColor}`}>
        {judge.motto}
      </p>
      <p className="mt-2.5 mb-2.5 text-[19px] leading-7">{judge.name}</p>
      <JudgeImage side={side} width={250} />
    </div>
  );
}
