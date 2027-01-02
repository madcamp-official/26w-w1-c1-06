import { useQuery } from "@tanstack/react-query";
import { getMe, logout } from "./api";
import { clearDraft } from "./draft";

import { logoutStorageKey, queryClient, userKey } from "./query-client";
import type { User } from "./types";

// 로그인한 사용자를 읽습니다. 로그인하지 않았으면 data.user가 null입니다.
export function useUser() {
  return useQuery({
    queryKey: userKey,
    queryFn: getMe,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
  });
}

// 같은 컴퓨터를 쓰는 다른 사람이 볼 수 없게 쓰던 고민도 지우고, 보던 화면을 새로 엽니다.
export async function logoutAndReload() {
  const user = queryClient.getQueryData<{ user: User | null }>(userKey)?.user;
  await logout();
  if (user) {
    clearDraft(user.id);
    try {
      localStorage.setItem(logoutStorageKey, `${user.id}:${Date.now()}`);
    } catch {
      // 저장이 차단된 탭은 포커스 복귀 시 세션을 확인합니다.
    }
  }
  window.location.reload();
}
