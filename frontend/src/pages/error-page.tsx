import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/button";
import { NoticeCard } from "@/components/notice-card";
import { PageMain } from "@/components/page-main";

// 화면을 그리다가 예상하지 못한 오류가 나면 빈 화면 대신 보여 줍니다.
export function ErrorPage() {
  return (
    <>
      <SiteHeader />
      <PageMain>
        <div className="mx-auto w-full max-w-[440px]">
          <NoticeCard
            title="화면을 열지 못했어요"
            description="잠깐 문제가 생겼어요. 새로고침해도 그대로면 홈으로 가 주세요."
          >
            <Button onClick={() => window.location.reload()}>새로고침</Button>
            <Button
              variant="light"
              onClick={() => window.location.assign("/")}
            >
              홈으로 가기
            </Button>
          </NoticeCard>
        </div>
      </PageMain>
    </>
  );
}
