import type { UseQueryResult } from "@tanstack/react-query";
import { useOnline } from "@/lib/use-online";
import { Button } from "./button";
import { NoticeCard } from "./notice-card";
import { PageMain } from "./page-main";

type Query = Pick<UseQueryResult, "data" | "isFetching" | "refetch">;

// 불러오는 동안 글자나 카드 자리에 놓는 회색 상자입니다.
function Block({ className }: { className: string }) {
  return (
    <div
      className={`rounded-[14px] border-3 border-line bg-surface motion-safe:animate-pulse ${className}`}
    />
  );
}

function LoadingText() {
  return (
    <p role="status" className="sr-only">
      불러오는 중이에요.
    </p>
  );
}

function LoadFailed({
  onRetry,
  title = "고민을 불러오지 못했어요",
}: {
  onRetry: () => void;
  title?: string;
}) {
  const isOnline = useOnline();

  return (
    <div className="mx-auto w-full max-w-[440px]">
      <NoticeCard
        title={title}
        description={
          isOnline
            ? "서버가 응답하지 않아요. 잠시 후 다시 시도해 주세요."
            : "인터넷 연결을 확인하고 다시 시도해 주세요."
        }
      >
        <Button onClick={onRetry}>다시 시도하기</Button>
      </NoticeCard>
    </div>
  );
}

// 카드 목록 자리에 불러오는 중이나 실패를 보여 줍니다.
export function CardsStatus({ query, errorTitle }: { query: Query; errorTitle?: string }) {
  if (!query.isFetching) return <LoadFailed title={errorTitle} onRetry={() => void query.refetch()} />;
  return (
    <>
      <LoadingText />
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((number) => (
          <Block key={number} className="h-[226px]" />
        ))}
      </div>
    </>
  );
}

// 화면 전체 자리에 불러오는 중이나 실패를 보여 줍니다.
export function PageStatus({ queries }: { queries: Query[] }) {
  const missing = queries.filter((query) => query.data === undefined);
  const isLoading = missing.some((query) => query.isFetching);

  return (
    <PageMain>
      {isLoading ? (
        <>
          <LoadingText />
          <Block className="h-[53px] max-w-[480px]" />
          <Block className="h-[200px]" />
          <Block className="h-[200px]" />
        </>
      ) : (
        <LoadFailed
          onRetry={() => missing.forEach((query) => void query.refetch())}
        />
      )}
    </PageMain>
  );
}
