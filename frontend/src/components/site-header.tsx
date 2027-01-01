import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "react-router";
import { logoutAndReload, useUser } from "@/lib/use-user";

const linkStyle =
  "rounded-[10px] px-1.5 py-2 leading-[27px] font-medium whitespace-nowrap hover:bg-surface sm:px-3.5";
const loginStyle =
  "rounded-[10px] border border-line bg-white px-1.5 py-2 leading-[27px] font-bold whitespace-nowrap hover:bg-surface sm:px-3.5";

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
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex min-h-[71px] max-w-[1160px] flex-wrap items-center justify-between gap-x-2 gap-y-1 px-6 py-2">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex size-[34px] -rotate-6 items-center justify-center rounded-[7px] bg-stamp font-stamp text-[21px] font-extrabold text-white">
            판
          </span>
          <span className="text-[19px] leading-7 font-bold">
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
            className="rounded-[10px] bg-ink px-2 py-2 leading-[27px] font-bold whitespace-nowrap text-white hover:bg-ink/85 sm:px-3.5"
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
