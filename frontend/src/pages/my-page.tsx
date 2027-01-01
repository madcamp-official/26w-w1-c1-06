import { useState } from "react";
import { ConcernCardGrid } from "@/components/concern-card";
import { LoginBox } from "@/components/login-box";
import { PageMain, PageTitle } from "@/components/page-main";
import { PageStatus } from "@/components/page-status";
import { Pills } from "@/components/pills";
import { useStore } from "@/lib/store";

type Tab = "written" | "voted";

const tabs: { value: Tab; label: string }[] = [
  { value: "written", label: "내가 쓴 고민" },
  { value: "voted", label: "투표한 고민" },
];

// 내 활동 화면 (주소: /my)
export function MyPage() {
  const [tab, setTab] = useState<Tab>("written");
  const store = useStore();
  if (store.status !== "ready") return <PageStatus status={store.status} />;
  if (!store.isLoggedIn) return <LoginBox next="/my" />;

  // 재판 중인 고민이 먼저, 그다음 최근에 끝난 순서로 보여 줍니다.
  const concerns = store.concerns
    .filter((concern) =>
      tab === "written" ? concern.isMine : concern.myVote !== null,
    )
    .sort((a, b) => b.endsAt - a.endsAt);

  return (
    <PageMain>
      <PageTitle>내 활동</PageTitle>
      <Pills
        label="내 활동"
        options={tabs}
        selected={tab}
        onSelect={setTab}
      />
      <ConcernCardGrid
        concerns={concerns}
        now={store.now}
        emptyText={
          tab === "written"
            ? "아직 쓴 고민이 없어요."
            : "아직 투표한 고민이 없어요."
        }
      />
    </PageMain>
  );
}
