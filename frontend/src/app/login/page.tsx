import { LoginBox } from "@/components/login-box";

// 로그인 화면 (주소: /login, 로그인 뒤 돌아갈 곳이 있으면 /login?next=/concerns/13)
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  // 우리 사이트 안의 주소로만 돌아갑니다.
  const isSafe = typeof next === "string" && /^\/(?![/\\])/.test(next);

  return <LoginBox next={isSafe ? next : "/"} />;
}
