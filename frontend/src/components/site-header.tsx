import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "react-router";
import { logoutAndReload, useUser } from "@/lib/use-user";

const linkStyle =
  "rounded-[10px] px-1.5 py-2 leading-[27px] font-bold whitespace-nowrap hover:bg-surface sm:px-3.5";
const loginStyle =
  "rounded-[10px] border-3 border-ink bg-white px-1.5 py-1 leading-[27px] font-bold whitespace-nowrap shadow-button hover:bg-surface active:translate-1 active:shadow-none sm:px-4";

const menus = [
  { to: "/mock", name: "모의 재판" },
  { to: "/concerns", name: "고민 목록" }, // 고민 상세에서도 켜집니다.
  { to: "/my", name: "내 활동" },
];

// 모든 화면 위에 있는 상단 바입니다.
export function SiteHeader() {
  const { pathname, search } = useLocation();
  const user = useUser();
  const logout = useMutation({ mutationFn: logoutAndReload });

  // 로그인한 뒤 보던 화면으로 돌아오도록 지금 주소를 함께 보냅니다.
  const loginPath =
    pathname === "/login"
      ? pathname + search
      : `/login?next=${encodeURIComponent(pathname + search)}`;

  return (
    <header className="border-b-4 border-ink bg-white">
      <div className="mx-auto flex min-h-[71px] max-w-[1168px] flex-wrap items-center justify-between gap-x-2 gap-y-1 px-6 py-2">
        <Link to="/" className="flex items-center gap-3">
          <CourthouseIcon />
          <span className="font-stamp text-[22px] leading-8 font-extrabold tracking-tight sm:text-2xl">
            익명 고민 재판소
          </span>
        </Link>

        <nav className="-mx-1.5 flex items-center gap-1 text-sm sm:mx-0 sm:gap-2 sm:text-base">
          {menus.map(({ to, name }) => {
            // 고민 접수(/concerns/new)에는 따로 버튼이 있습니다.
            const isCurrent =
              pathname !== "/concerns/new" &&
              (pathname === to || pathname.startsWith(`${to}/`));
            return (
              <Link
                key={to}
                to={to}
                aria-current={isCurrent ? "page" : undefined}
                className={`${linkStyle} ${isCurrent ? "text-side-a" : ""}`}
              >
                {name}
              </Link>
            );
          })}
          <Link
            to="/concerns/new"
            className="rounded-[10px] border-3 border-ink bg-stamp px-1.5 py-1 leading-[27px] font-bold whitespace-nowrap text-white shadow-button hover:bg-[#c22921] active:translate-1 active:shadow-none sm:mr-3 sm:px-4"
          >
            고민 접수
          </Link>
          {user.data?.user ? (
            <button
              type="button"
              className={loginStyle}
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              로그아웃
            </button>
          ) : (
            <Link
              to={loginPath}
              // 로그인했는지 알기 전에는 자리만 잡아 둡니다.
              className={`${loginStyle} ${user.isPending ? "invisible" : ""}`}
            >
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

// 법원 건물 모양의 로고
function CourthouseIcon() {
  return (
    <svg viewBox="0 0 34 32" aria-hidden className="w-[34px] shrink-0 fill-ink">
      <path d="M17 1 32 9.5V12H2V9.5Z" />
      <path d="M6 14h4.5v10H6zM14.75 14h4.5v10h-4.5zM23.5 14H28v10h-4.5z" />
      <path d="M3 25.5h28V28H3zM1 29h32v2.5H1z" />
      <circle cx="17" cy="7.6" r="1.7" className="fill-white" />
    </svg>
  );
}
