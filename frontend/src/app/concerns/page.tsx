"use client";

import { useState } from "react";
import { ConcernCardGrid } from "@/components/concern-card";
import { PageMain, PageTitle } from "@/components/page-main";
import { Pills } from "@/components/pills";
import { categories, categoryLabels, type Category } from "@/lib/concerns";
import { useStore } from "@/lib/store";
import { getStatus, sortByVotes } from "@/lib/trial";

type Filter = "전체" | Category;

const filters: { value: Filter; label: string }[] = [
  { value: "전체", label: "전체" },
  ...categories.map((value) => ({ value, label: categoryLabels[value] })),
];

// 고민 목록 화면 (주소: /concerns)
export default function ConcernListPage() {
  const [filter, setFilter] = useState<Filter>("전체");
  const store = useStore();

  const concerns = sortByVotes(
    (store?.concerns ?? []).filter(
      (concern) =>
        store &&
        getStatus(concern, store.now) === "open" &&
        (filter === "전체" || concern.category === filter),
    ),
  );

  return (
    <PageMain>
      <PageTitle>고민 목록</PageTitle>
      <Pills
        label="카테고리"
        options={filters}
        selected={filter}
        onSelect={setFilter}
      />
      <p className="text-[15px] leading-6 font-bold">투표수 많은 순</p>
      {store && (
        <ConcernCardGrid
          concerns={concerns}
          now={store.now}
          emptyText="지금 재판 중인 고민이 없어요."
        />
      )}
    </PageMain>
  );
}
