import { goToGoogleLogin } from "@/lib/api";
import { saveReturnPath } from "@/lib/login-return";
import { Button, ButtonLink } from "./button";
import { Court } from "./judge";

// 로그인해야 볼 수 있는 화면입니다.
const loginOnlyPaths = ["/random", "/my", "/concerns/new"];

// next: 로그인한 뒤에 갈 주소
export function LoginBox({ next, expired = false }: { next: string; expired?: boolean }) {
  const isLoginOnly = loginOnlyPaths.includes(next.split("?")[0]);

  return (
    <main>
      <Court>
        <div className="mx-auto flex max-w-[440px] flex-col gap-3.5 rounded-[16px] border-4 border-ink bg-white p-7 shadow-hero">
          <h1 className="font-title text-[32px] leading-10">
            로그인하고 배심원석에 앉으세요
          </h1>
          <p className="leading-[27px] text-ink-soft">
            구경은 그냥 하셔도 돼요. 투표, 댓글, 고민 접수에만 로그인이 필요해요.
          </p>
          {expired && <p role="status">로그인이 만료됐어요. 다시 로그인하면 보던 화면으로 돌아가요.</p>}
          <Button
            onClick={() => {
              saveReturnPath(next);
              void goToGoogleLogin();
            }}
          >
            Google로 계속하기
          </Button>
          <ButtonLink to={isLoginOnly ? "/" : next} variant="light">
            구경만 할게요
          </ButtonLink>
        </div>
      </Court>
    </main>
  );
}
