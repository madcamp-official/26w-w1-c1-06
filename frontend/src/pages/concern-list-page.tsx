import { useState } from "react";
import { useSearchParams } from "react-router";
import { ConcernCardGrid } from "@/components/concern-card";
import { PageMain, PageTitle } from "@/components/page-main";
import { LoadFailed, LoadingCards } from "@/components/page-status";
import { Pills } from "@/components/pills";
import { Tabs } from "@/components/tabs";
import { categories, categoryLabels, type Category } from "@/lib/concerns";
import { useStore } from "@/lib/store";
import { getStatus, sortByVotes } from "@/lib/trial";

type Filter = "전체" | Category;

const filters: { value: Filter; label: string }[] = [
  { value: "전체", label: "전체" },
  ...categories.map((value) => ({ value, label: categoryLabels[value] })),
];

type Tab = "open" | "ended";

const tabs: { value: Tab; label: string }[] = [
  { value: "open", label: "재판 중" },
  { value: "ended", label: "끝난 재판" },
];

// 고민 목록 화면 (주소: /concerns, 끝난 재판은 /concerns?tab=ended)
export function ConcernListPage() {
  const [filter, setFilter] = useState<Filter>("전체");
  // 고른 탭을 주소에 적어 두면 상세를 보고 돌아와도 그대로입니다.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "ended" ? "ended" : "open";
  const store = useStore();

  return (
    <PageMain>
      <PageTitle>고민 목록</PageTitle>
      <Tabs
        label="재판 상태"
        options={tabs}
        selected={tab}
        onSelect={(next) =>
          setSearchParams(next === "ended" ? { tab: next } : {}, {
            replace: true,
            preventScrollReset: true,
          })
        }
      />
      <Pills
        label="카테고리"
        options={filters}
        selected={filter}
        onSelect={setFilter}
      />
      <p className="text-[15px] leading-6 font-bold">투표수 많은 순</p>
      {store.status === "loading" && <LoadingCards />}
      {store.status === "failed" && <LoadFailed />}
      {store.status === "ready" && (
        <ConcernCardGrid
          concerns={sortByVotes(
            store.concerns.filter(
              (concern) =>
                (getStatus(concern, store.now) === "open") ===
                  (tab === "open") &&
                (filter === "전체" || concern.category === filter),
            ),
          )}
          now={store.now}
          emptyText={
            tab === "open"
              ? "지금 재판 중인 고민이 없어요."
              : "아직 끝난 재판이 없어요."
          }
        />
      )}
    </PageMain>
  );
}
