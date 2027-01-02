import { Navigate, useSearchParams } from "react-router";
import { LoginBox } from "@/components/login-box";
import { toSafePath } from "@/lib/login-return";
import { useUser } from "@/lib/use-user";

// 로그인 화면 (주소: /login, 로그인 뒤 돌아갈 곳이 있으면 /login?next=/concerns/13)
export function LoginPage() {
  const [searchParams] = useSearchParams();
  const next = toSafePath(searchParams.get("next"));
  const user = useUser();

  // 이미 로그인했으면 보던 화면으로 보냅니다.
  if (user.data?.user) return <Navigate to={next} replace />;
  return <LoginBox next={next} expired={searchParams.get("expired") === "1"} />;
}
