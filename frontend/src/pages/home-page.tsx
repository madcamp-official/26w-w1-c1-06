import { useQuery } from "@tanstack/react-query";
import { ButtonLink } from "@/components/button";
import { EmptyText } from "@/components/concern-card";
import { PageStatus } from "@/components/page-status";
import { RankingRow } from "@/components/ranking-row";
import { TodayConcern } from "@/components/today-concern";
import { getTodayCase, getTop10 } from "@/lib/api";
import { useNow } from "@/lib/use-now";

// 홈 화면 (주소: /)
export function HomePage() {
  const now = useNow();
  const today = useQuery({
    queryKey: ["cases", "today"],
    queryFn: getTodayCase,
  });
  const top10 = useQuery({ queryKey: ["cases", "top10"], queryFn: getTop10 });
  if (!today.data || !top10.data) return <PageStatus queries={[today, top10]} />;

  return (
    <main>
      {today.data.item && <TodayConcern concern={today.data.item} now={now} />}

      <section className="mx-auto max-w-[1160px] px-6 py-12">
        <h2 className="text-2xl leading-[34px] font-bold">고민 TOP 10</h2>
        <p className="mt-1.5 leading-[27px] text-ink-soft">
          지금 재판 중인 고민을 투표수가 많은 순서로 보여 드려요.
        </p>
        {top10.data.items.length > 0 ? (
          <ol className="mt-1.5">
            {top10.data.items.map((concern, index) => (
              <RankingRow
                key={concern.id}
                rank={index + 1}
                concern={concern}
                now={now}
              />
            ))}
          </ol>
        ) : (
          <div className="mt-5">
            <EmptyText>지금 재판 중인 고민이 없어요.</EmptyText>
          </div>
        )}
        <div className="mt-[26px] mb-5 flex justify-center">
          <ButtonLink to="/concerns" variant="light" className="w-[180px]">
            고민 모두 보기
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
