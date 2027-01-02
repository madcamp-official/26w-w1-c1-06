import { Link, useLocation } from "react-router";
import { categories } from "@/lib/types";
import { ButtonLink } from "./button";

export function RandomCaseLink({ className, currentId }: {
  className?: string;
  currentId?: number;
}) {
  const { state, pathname, search } = useLocation();
  const params = new URLSearchParams();
  const activeId = currentId ?? Number(pathname.match(/^\/concerns\/(\d+)$/)?.[1]);
  const category = pathname === "/concerns"
    ? new URLSearchParams(search).get("category")
    : state?.assignedCategory;
  if (categories.some((value) => value === category)) params.set("category", category);
  if (activeId) params.set("exclude", String(activeId));
  const listPath = pathname === "/concerns" ? pathname + search : state?.listPath;
  const to = { pathname: "/random", search: params.toString() };
  const replace = Boolean(activeId && (state?.assigned || listPath));

  if (!currentId) {
    if (pathname === "/random") {
      return <span className={className} aria-current="page">고민 뽑기</span>;
    }
    return (
      <Link to={to} state={{ listPath }} replace={replace} className={className}>
        고민 뽑기
      </Link>
    );
  }

  return (
    <ButtonLink
      to={to}
      state={{ listPath }}
      replace={replace}
      variant="light"
      className="next-trial gap-2"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        className="size-6 shrink-0 stroke-current"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <g className="trial-gavel" transform="rotate(40 10 10)">
          <rect x="12" y="8" width="17" height="4" rx="2" fill="#b96a35" />
          <rect x="6" y="4" width="8" height="12" fill="#f2a54b" />
          <rect x="5" y="2" width="10" height="3.5" rx="1" fill="#b96a35" />
          <rect x="5" y="14.5" width="10" height="3.5" rx="1" fill="#b96a35" />
        </g>
        <path
          className="gavel-impact"
          d="M2 19 1 17 M16 19l2-2 M17 22h3"
          strokeLinecap="round"
          opacity="0"
        />
        <rect x="2" y="22" width="13" height="3.5" rx="1.5" fill="#b96a35" />
      </svg>
      다음 재판 참여하기
    </ButtonLink>
  );
}
