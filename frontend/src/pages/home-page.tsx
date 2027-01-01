import { ButtonLink } from "@/components/button";
import { PageStatus } from "@/components/page-status";
import { RankingRow } from "@/components/ranking-row";
import { TodayConcern } from "@/components/today-concern";
import { useStore } from "@/lib/store";
import { getStatus, sortByVotes } from "@/lib/trial";

// 홈 화면 (주소: /)
export function HomePage() {
  const store = useStore();
  if (store.status !== "ready") return <PageStatus status={store.status} />;

  const { now } = store;
  const top10 = sortByVotes(
    store.concerns.filter((concern) => getStatus(concern, now) === "open"),
  ).slice(0, 10);

  return (
    <main>
      {/* 지금은 투표가 가장 많은 고민을 보여 줍니다. 하루에 한 번 고르는 일은 백엔드가 합니다. */}
      {top10.length > 0 && <TodayConcern concern={top10[0]} now={now} />}

      <section className="mx-auto max-w-[1160px] px-6 py-12">
        <h2 className="text-2xl leading-[34px] font-bold">고민 TOP 10</h2>
        <p className="mt-1.5 leading-[27px] text-ink-soft">
          지금 재판 중인 고민을 투표수가 많은 순서로 보여 드려요.
        </p>
        <ol className="mt-1.5">
          {top10.map((concern, index) => (
            <RankingRow
              key={concern.id}
              rank={index + 1}
              concern={concern}
              now={now}
            />
          ))}
        </ol>
        <div className="mt-[26px] mb-5 flex justify-center">
          <ButtonLink to="/concerns" variant="light" className="w-[180px]">
            고민 모두 보기
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
