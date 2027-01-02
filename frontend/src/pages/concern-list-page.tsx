import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { Button } from "@/components/button";
import { ConcernCardGrid } from "@/components/concern-card";
import { ErrorText } from "@/components/field";
import { PageMain, PageTitle } from "@/components/page-main";
import { CardsStatus } from "@/components/page-status";
import { Pills } from "@/components/pills";
import { Segment } from "@/components/segment";
import { Tabs } from "@/components/tabs";
import { getCases } from "@/lib/api";
import {
  categories,
  categoryLabels,
  type CaseCard,
  type CaseListFilter,
} from "@/lib/types";
import { getRefetchInterval } from "@/lib/trial";
import { useNow } from "@/lib/use-now";

const statusOptions: { value: CaseListFilter["status"]; label: string }[] = [
  { value: "open", label: "진행 중" },
  { value: "closed", label: "끝난 사건" },
];

const categoryOptions = [
  { value: "ALL" as const, label: "전체" },
  ...categories.map((value) => ({ value, label: categoryLabels[value] })),
];

const sortOptions: { value: CaseListFilter["sort"]; label: string }[] = [
  { value: "votes", label: "투표수 순" },
  { value: "latest", label: "최신순" },
];

// 고민 목록 화면 (주소: /concerns)
// 고른 조건은 주소에 적어 둡니다. 예: /concerns?status=closed&category=WORK&sort=latest
// 그래서 상세를 보고 돌아와도 그대로입니다.
export function ConcernListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter: CaseListFilter = {
    status: searchParams.get("status") === "closed" ? "closed" : "open",
    sort: searchParams.get("sort") === "latest" ? "latest" : "votes",
    category:
      categories.find((value) => value === searchParams.get("category")) ??
      null,
  };

  const query = useInfiniteQuery({
    queryKey: ["cases", "list", filter],
    queryFn: ({ pageParam }) => getCases(filter, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length + 1 : undefined,
    refetchInterval: ({ state }) =>
      getRefetchInterval(state.data?.pages.flatMap((page) => page.items) ?? []),
    // 상세를 오래 읽고 돌아와도 더 본 고민이 남아 있게 30분 동안 기억합니다.
    gcTime: 30 * 60_000,
  });
  const concerns = removeRepeated(
    query.data?.pages.flatMap((page) => page.items) ?? [],
  );
  const now = useNow(concerns);

  function select(name: keyof CaseListFilter, value: string) {
    const next = new URLSearchParams(searchParams);
    next.set(name, value);
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <PageMain>
      <PageTitle>고민 목록</PageTitle>
      <Tabs
        label="사건 상태"
        options={statusOptions}
        selected={filter.status}
        onSelect={(status) => select("status", status)}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pills
          label="카테고리"
          options={categoryOptions}
          selected={filter.category ?? "ALL"}
          onSelect={(category) => select("category", category)}
        />
        <Segment
          label="정렬"
          options={sortOptions}
          selected={filter.sort}
          onSelect={(sort) => select("sort", sort)}
        />
      </div>

      {query.data ? (
        <ConcernCardGrid
          concerns={concerns}
          now={now}
          showResult
          emptyText={
            filter.status === "open"
              ? "지금 재판 중인 사건이 없어요."
              : "아직 판결이 끝난 사건이 없어요."
          }
        />
      ) : (
        <CardsStatus query={query} />
      )}

      {query.hasNextPage && (
        <div className="mt-1.5 flex flex-col items-center gap-2">
          {query.isFetchNextPageError && (
            <ErrorText>더 불러오지 못했어요. 다시 시도해 주세요.</ErrorText>
          )}
          <Button
            variant="light"
            className="w-[140px]"
            disabled={query.isFetchingNextPage}
            onClick={() => query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "불러오는 중" : "더 보기"}
          </Button>
        </div>
      )}
    </PageMain>
  );
}

// 보는 사이에 투표수가 바뀌면 다음 쪽에 같은 고민이 또 올 수 있어서 한 번만 남깁니다.
function removeRepeated(concerns: CaseCard[]): CaseCard[] {
  return [...new Map(concerns.map((item) => [item.id, item])).values()];
}
