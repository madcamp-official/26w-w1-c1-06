import { useQuery } from "@tanstack/react-query";
import { getMe, logout } from "./api";
import { clearDraft } from "./draft";

export const userKey = ["me"];

// 로그인한 사용자를 읽습니다. 로그인하지 않았으면 data.user가 null입니다.
export function useUser() {
  // 로그인 상태는 화면을 옮길 때마다 다시 묻지 않습니다.
  return useQuery({ queryKey: userKey, queryFn: getMe, staleTime: Infinity });
}

// 같은 컴퓨터를 쓰는 다른 사람이 볼 수 없게 쓰던 고민도 지우고, 보던 화면을 새로 엽니다.
export async function logoutAndReload() {
  await logout();
  clearDraft();
  window.location.reload();
}
