import { useSearchParams } from "react-router";
import { LoginBox } from "@/components/login-box";
import { PageStatus } from "@/components/page-status";
import { useStore } from "@/lib/store";

// 로그인 화면 (주소: /login, 로그인 뒤 돌아갈 곳이 있으면 /login?next=/concerns/13)
export function LoginPage() {
  const store = useStore();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  // 우리 사이트 안의 주소로만 돌아갑니다.
  const isSafe = /^\/(?![/\\])/.test(next);

  if (store.status !== "ready") return <PageStatus status={store.status} />;
  return <LoginBox next={isSafe ? next : "/"} />;
}
