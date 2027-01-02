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
      className="gap-2"
    >
      <span aria-hidden>🎲</span>
      다음 재판 참여하기
    </ButtonLink>
  );
}
