import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ConcernCardGrid, EmptyText } from "@/components/concern-card";
import { LoginBox } from "@/components/login-box";
import { PageMain, PageTitle } from "@/components/page-main";
import { CardsStatus, PageStatus } from "@/components/page-status";
import { Pills } from "@/components/pills";
import { getMyCases, getMyVotes, readyFeatures } from "@/lib/api";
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
  const [tab, setTab] = useState<Tab>("written");
  const user = useUser();
  const query = useQuery({
    queryKey: ["cases", "my", tab],
    queryFn: tab === "written" ? getMyCases : getMyVotes,
    enabled: readyFeatures.myCases && Boolean(user.data?.user),
    refetchInterval: ({ state }) =>
      getRefetchInterval(state.data?.items ?? []),
  });
  const now = useNow(query.data?.items);

  if (!user.data) return <PageStatus queries={[user]} />;
  if (!user.data.user) return <LoginBox next="/my" />;

  if (!readyFeatures.myCases) {
    return (
      <PageMain>
        <PageTitle>내 활동</PageTitle>
        <EmptyText>내 활동은 준비 중이에요.</EmptyText>
      </PageMain>
    );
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
