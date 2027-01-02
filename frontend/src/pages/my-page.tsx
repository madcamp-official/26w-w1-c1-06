import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { ConcernCardGrid } from "@/components/concern-card";
import { LoginBox } from "@/components/login-box";
import { PageMain, PageTitle } from "@/components/page-main";
import { CardsStatus, PageStatus } from "@/components/page-status";
import { Pills } from "@/components/pills";
import { getMyCases, getMyVotes } from "@/lib/api";
import { getRefetchInterval } from "@/lib/trial";
import { useNow } from "@/lib/use-now";
import { useUser } from "@/lib/use-user";

type Tab = "written" | "voted";

const tabs: { value: Tab; label: string }[] = [
  { value: "written", label: "내가 쓴 고민" },
  { value: "voted", label: "투표한 고민" },
];

// 내 활동 화면 (주소: /my)
export function MyPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "voted" ? "voted" : "written";
  function setTab(next: Tab) {
    void setParams(next === "voted" ? { tab: next } : {}, { replace: true });
  }

  const user = useUser();
  const query = useQuery({
    queryKey: ["cases", "my", user.data?.user?.id, tab],
    queryFn: tab === "written" ? getMyCases : getMyVotes,
    enabled: Boolean(user.data?.user),
    refetchInterval: ({ state }) =>
      getRefetchInterval(state.data?.items ?? []),
  });
  const now = useNow(query.data?.items);

  if (!user.data) return <PageStatus queries={[user]} />;
  if (!user.data.user) {
    return <LoginBox next={tab === "voted" ? "/my?tab=voted" : "/my"} />;
  }

  return (
    <PageMain>
      <PageTitle>내 활동</PageTitle>
      <Pills label="내 활동" options={tabs} selected={tab} onSelect={setTab} />
      {query.data ? (
        <ConcernCardGrid
          concerns={query.data.items}
          now={now}
          emptyText={
            tab === "written"
              ? "아직 쓴 고민이 없어요."
              : "아직 투표한 고민이 없어요."
          }
        />
      ) : (
        <CardsStatus query={query} />
      )}
    </PageMain>
  );
}
