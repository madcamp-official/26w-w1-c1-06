import { Outlet, ScrollRestoration } from "react-router";
import { SiteHeader } from "./site-header";
import { OfflineBanner, ToastMessage } from "./status-messages";

// 모든 화면을 감싸는 공통 틀입니다. 각 화면이 Outlet 자리에 들어갑니다.
export function Layout() {
  return (
    <>
      <SiteHeader />
      <OfflineBanner />
      <Outlet />
      <ToastMessage />
      {/* 화면을 옮기면 맨 위로, 뒤로 가면 보던 위치로 스크롤합니다. */}
      <ScrollRestoration />
    </>
  );
}
