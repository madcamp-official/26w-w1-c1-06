import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { ConcernCard, EmptyText } from "@/components/concern-card";
import { PageStatus } from "@/components/page-status";
import { RankingRow } from "@/components/ranking-row";
import { TodayConcern } from "@/components/today-concern";
import { getTodayCase, getTop10 } from "@/lib/api";
import { getRefetchInterval } from "@/lib/trial";
import { useNow } from "@/lib/use-now";

// 홈을 켜 두어도 순위와 0시에 바뀌는 오늘의 고민이 맞도록 1분마다 다시 불러옵니다.
const MINUTE = 60_000;

// 홈 화면 (주소: /)
export function HomePage() {
  const today = useQuery({
    queryKey: ["cases", "today"],
    queryFn: getTodayCase,
    refetchInterval: ({ state }) =>
      getRefetchInterval(state.data?.item ? [state.data.item] : [], MINUTE),
  });
  const top10 = useQuery({
    queryKey: ["cases", "top10"],
    queryFn: getTop10,
    refetchInterval: ({ state }) =>
      getRefetchInterval(state.data?.items ?? [], MINUTE),
  });
  const now = useNow([
    ...(today.data?.item ? [today.data.item] : []),
    ...(top10.data?.items ?? []),
  ]);
  if (!today.data || !top10.data) return <PageStatus queries={[today, top10]} />;

  const { items } = top10.data;

  return (
    <main>
      {today.data.item && <TodayConcern concern={today.data.item} now={now} />}

      <section className="mx-auto max-w-[1168px] px-6 pt-12 pb-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-title text-[32px] leading-10 whitespace-nowrap sm:text-[40px] sm:leading-[48px]">고민 TOP 10</h2>
          <Link
            to="/concerns"
            className="leading-[27px] font-bold whitespace-nowrap underline-offset-4 hover:underline"
          >
            고민 모두 보기 ›
          </Link>
        </div>
        {items.length === 0 && (
          <EmptyText>지금 재판 중인 고민이 없어요.</EmptyText>
        )}
        {/* 3위까지는 카드, 4위부터는 한 줄로 보여 줍니다. */}
        <ol className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 3).map((concern, index) => (
            <li key={concern.id}>
              <ConcernCard concern={concern} now={now} rank={index + 1} />
            </li>
          ))}
        </ol>
        <ol start={4} className="mt-8">
          {items.slice(3).map((concern, index) => (
            <RankingRow
              key={concern.id}
              rank={index + 4}
              concern={concern}
              now={now}
            />
          ))}
        </ol>
      </section>
    </main>
  );
}
