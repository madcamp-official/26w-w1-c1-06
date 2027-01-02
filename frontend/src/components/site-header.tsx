import { RandomCaseLink } from "./random-case-link";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "react-router";
import { showToast } from "@/lib/toast";
import { logoutAndReload, useUser } from "@/lib/use-user";

const linkStyle =
  "rounded-[10px] px-1.5 py-2 leading-[27px] font-bold whitespace-nowrap hover:bg-surface lg:px-3.5";
const loginStyle =
  "max-lg:absolute max-lg:right-3 sm:max-lg:right-6 max-lg:top-2 rounded-[10px] border-3 border-ink bg-white px-1.5 py-1 leading-[27px] font-bold whitespace-nowrap shadow-button hover:bg-surface active:translate-1 active:shadow-none sm:px-4";

const menus = [
  { to: "/mock", name: "모의 재판" },
  { to: "/random", name: "고민 뽑기" },
  { to: "/concerns", name: "고민 목록" }, // 고민 상세에서도 켜집니다.
  { to: "/my", name: "내 활동" },
];

// 모든 화면 위에 있는 상단 바입니다.
export function SiteHeader() {
  const { pathname, search } = useLocation();
  const user = useUser();
  const logout = useMutation({
    mutationFn: logoutAndReload,
    onError: () =>
      showToast("로그아웃하지 못했어요. 다시 시도해 주세요.", true),
  });

  // 로그인한 뒤 보던 화면으로 돌아오도록 지금 주소를 함께 보냅니다.
  const loginPath =
    pathname === "/login"
      ? pathname + search
      : `/login?next=${encodeURIComponent(pathname + search)}`;

  return (
    <header className="border-b-4 border-ink bg-white">
      <div className="relative mx-auto flex min-h-[71px] max-w-[1168px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 sm:px-6 py-2">
        <Link to="/" className="flex min-h-11 items-center gap-2 sm:gap-3">
          <CourthouseIcon />
          <span className="font-stamp text-[24px] max-[360px]:text-[20px] leading-8 font-extrabold tracking-tight sm:text-[26px]">
            익명 고민 재판소
          </span>
        </Link>

        <nav className="max-lg:w-full max-lg:justify-between flex flex-wrap items-center gap-x-0.5 gap-y-1 text-xs min-[360px]:text-sm max-[360px]:[&>*]:px-0.5 max-[360px]:[&>*]:tracking-tight sm:gap-x-2 lg:gap-2 lg:text-base">
          {menus.map(({ to, name }) => {
            // 고민 접수(/concerns/new)에는 따로 버튼이 있습니다.
            const isCurrent =
              pathname !== "/concerns/new" &&
              (pathname === to || pathname.startsWith(`${to}/`));
            if (to === "/random") {
              return <RandomCaseLink key={to} className={linkStyle} />;
            }
            return (
              <Link
                key={to}
                to={to}
                aria-current={isCurrent ? "page" : undefined}
                className={linkStyle}
              >
                {name}
              </Link>
            );
          })}
          <Link
            to="/concerns/new"
            className="rounded-[10px] border-3 border-ink bg-stamp px-1.5 py-1 leading-[27px] font-bold whitespace-nowrap text-white shadow-button hover:bg-[#c22921] active:translate-1 active:shadow-none lg:mr-3 sm:px-4"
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
              {logout.isPending ? "나가는 중" : "로그아웃"}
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
    <svg viewBox="0 0 34 32" aria-hidden className="w-[38px] shrink-0 fill-ink">
      <path d="M17 1 32 9.5V12H2V9.5Z" />
      <path d="M6 14h4.5v10H6zM14.75 14h4.5v10h-4.5zM23.5 14H28v10h-4.5z" />
      <path d="M3 25.5h28V28H3zM1 29h32v2.5H1z" />
      <circle cx="17" cy="7.6" r="1.7" className="fill-white" />
    </svg>
  );
}
