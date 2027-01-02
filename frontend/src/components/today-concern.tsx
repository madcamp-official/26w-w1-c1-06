import type { UseQueryResult } from "@tanstack/react-query";
import { getStatusText, isClosing } from "@/lib/trial";
import type { CaseCard } from "@/lib/types";
import { Button, ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { Court } from "./judge";

// 홈 맨 위의 "오늘의 고민"입니다.
export function TodayConcern({
  query,
  now,
}: {
  query: UseQueryResult<{ item: CaseCard | null }>;
  now: number;
}) {
  const concern = query.data?.item;
  return (
    <Court>
      <section className="relative rounded-[16px] border-4 border-ink bg-white px-4 pt-9 pb-5 shadow-hero sm:px-8 sm:pt-10 sm:pb-6">
        <p className="absolute -top-[22px] left-7 -rotate-2 border-4 border-ink bg-stamp px-5 py-1 font-title text-2xl leading-8 text-white">
          오늘의 고민
        </p>
        {concern ? (
          <TodayDetails concern={concern} now={now} />
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center gap-5 text-center">
            {query.data ? (
              <>
                <h1 className="font-title text-2xl">아직 오늘의 고민이 없어요</h1>
                <ButtonLink to="/concerns/new">고민 접수하기</ButtonLink>
              </>
            ) : query.isFetching ? (
              <p role="status">오늘의 고민을 불러오는 중이에요.</p>
            ) : (
              <>
                <p role="alert" className="font-bold">오늘의 고민을 불러오지 못했어요.</p>
                <Button onClick={() => query.refetch()}>다시 시도하기</Button>
              </>
            )}
          </div>
        )}
      </section>
    </Court>
  );
}

function TodayDetails({ concern, now }: { concern: CaseCard; now: number }) {
  const isOpen = concern.status === "OPEN" && !isClosing(concern, now);
  const canVote = isOpen && !concern.voted && !concern.isMine;

  return (
    <>
      {/* 작은 화면에서는 카테고리 아래에 제목을 표시합니다. */}
      <div className="mb-3 sm:float-right sm:-mt-4 sm:ml-3">
        <CategoryChip category={concern.category} />
      </div>
      <h1 className="font-title text-[28px] leading-9 sm:text-[42px] sm:leading-[52px]">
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
        <ButtonLink to={`/concerns/${concern.id}`} className="max-sm:w-full">
          {canVote ? "투표하러 가기" : "결과 보러 가기"}
        </ButtonLink>
      </div>
    </>
  );
}

// 고민의 앞 두 문장만 보여 줍니다.
function getFirstSentences(body: string): string {
  const match = body.match(/^.+?[.?!](\s.+?[.?!])?(?=\s|$)/);
  return match ? match[0] : body;
}
