import { Link } from "react-router";
import { useNavigate } from "react-router";
import { logout, useStore } from "@/lib/store";

const linkStyle =
  "rounded-[10px] px-2.5 py-2 leading-[27px] font-medium whitespace-nowrap hover:bg-surface sm:px-3.5";
const loginStyle =
  "rounded-[10px] border border-line bg-white px-2.5 py-2 leading-[27px] font-bold whitespace-nowrap hover:bg-surface sm:px-3.5";

// 모든 화면 위에 있는 상단 바입니다.
export function SiteHeader() {
  const navigate = useNavigate();
  const store = useStore();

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

        <nav className="-mx-2.5 flex items-center gap-1 sm:mx-0 sm:gap-2">
          <Link to="/concerns" className={linkStyle}>
            고민 목록
          </Link>
          <Link to="/my" className={linkStyle}>
            내 활동
          </Link>
          <Link
            to="/concerns/new"
            className="rounded-[10px] bg-ink px-2.5 py-2 leading-[27px] font-bold whitespace-nowrap text-white hover:bg-ink/85 sm:px-3.5"
          >
            고민 접수
          </Link>
          {store.status === "ready" && store.isLoggedIn ? (
            <button
              type="button"
              className={loginStyle}
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              로그아웃
            </button>
          ) : (
            <Link
              to="/login"
              // 로그인했는지 알기 전에는 자리만 잡아 둡니다.
              className={`${loginStyle} ${store.status === "loading" ? "invisible" : ""}`}
            >
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
