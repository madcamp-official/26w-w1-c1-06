import { reload } from "@/lib/store";
import { Button } from "./button";
import { NoticeCard } from "./notice-card";
import { PageMain } from "./page-main";

// 불러오는 동안 글자나 카드 자리에 놓는 회색 상자입니다.
function Block({ className }: { className: string }) {
  return (
    <div
      className={`rounded-[18px] bg-surface motion-safe:animate-pulse ${className}`}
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

// 카드 목록을 불러오는 중
export function LoadingCards() {
  return (
    <>
      <LoadingText />
      <div className="grid gap-x-[19px] gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((number) => (
          <Block key={number} className="h-[190px]" />
        ))}
      </div>
    </>
  );
}

// 화면 전체를 불러오는 중
export function LoadingPage() {
  return (
    <PageMain>
      <LoadingText />
      <Block className="h-[53px] max-w-[480px]" />
      <Block className="h-[200px]" />
      <Block className="h-[200px]" />
    </PageMain>
  );
}

// 불러오지 못했을 때
export function LoadFailed() {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <NoticeCard
        title="고민을 불러오지 못했어요"
        description="인터넷 연결을 확인하고 다시 시도해 주세요."
      >
        <Button onClick={reload}>다시 시도하기</Button>
      </NoticeCard>
    </div>
  );
}

// 데이터가 준비되기 전에 화면 대신 보여 줍니다.
export function PageStatus({ status }: { status: "loading" | "failed" }) {
  if (status === "loading") return <LoadingPage />;
  return (
    <PageMain>
      <LoadFailed />
    </PageMain>
  );
}
