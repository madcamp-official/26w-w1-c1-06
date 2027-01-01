import { useSearchParams } from "react-router";
import { LoginBox } from "@/components/login-box";

// 로그인 화면 (주소: /login, 로그인 뒤 돌아갈 곳이 있으면 /login?next=/concerns/13)
export function LoginPage() {
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  // 우리 사이트 안의 주소로만 돌아갑니다.
  const isSafe = /^\/(?![/\\])/.test(next);

  return <LoginBox next={isSafe ? next : "/"} />;
}
