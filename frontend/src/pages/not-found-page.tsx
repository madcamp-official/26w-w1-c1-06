import { ButtonLink } from "@/components/button";
import { NoticeCard } from "@/components/notice-card";
import { PageMain } from "@/components/page-main";

// 없는 주소로 들어왔을 때 보이는 화면
export function NotFoundPage() {
  return (
    <PageMain>
      <div className="mx-auto w-full max-w-[440px]">
        <NoticeCard
          title="페이지를 찾을 수 없어요"
          description="주소를 다시 확인해 주세요."
        >
          <ButtonLink to="/">홈으로 가기</ButtonLink>
        </NoticeCard>
      </div>
    </PageMain>
  );
}
