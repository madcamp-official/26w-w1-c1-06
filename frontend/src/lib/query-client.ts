import { QueryClient } from "@tanstack/react-query";
import { LOGIN_REQUIRED_EVENT } from "./api";
import type { User } from "./types";
import { clearDraft } from "./draft";

export const userKey = ["me"] as const;
export const logoutStorageKey = "court-logout";

// 서버에서 받은 데이터를 기억해 두는 곳입니다.
// 뒤로 가면 기억해 둔 내용을 바로 보여 주고, 그사이 바뀐 것을 다시 받아 옵니다.
export const queryClient = new QueryClient({
  defaultOptions: {
    // 실패하면 바로 "다시 시도하기"를 보여 줍니다.
    queries: { retry: false },
    // 인터넷이 끊겼을 때 투표나 댓글을 쌓아 두었다가 몰래 보내지 않고 바로 실패를 알립니다.
    mutations: { networkMode: "always" },
  },
});

// 계정이 바뀌면 이전 화면의 캐시와 진행 중인 입력까지 함께 정리합니다.
let leaving = false;
function changeSession(expired: boolean) {
  if (leaving) return;
  leaving = true;
  queryClient.clear();
  if (expired && location.pathname !== "/login") {
    const next = location.pathname + location.search + location.hash;
    location.replace(`/login?expired=1&next=${encodeURIComponent(next)}`);
  } else {
    location.reload();
  }
}

let previousId: number | null | undefined;
queryClient.getQueryCache().subscribe((event) => {
  if (event.type !== "updated" || event.action.type !== "success" ||
      event.query.queryKey[0] !== "me") return;
  const { user } = event.query.state.data as { user: User | null };
  const currentId = user?.id ?? null;
  const changed = previousId !== undefined && previousId !== currentId;
  previousId = currentId;
  if (changed) changeSession(currentId === null);
});

window.addEventListener(LOGIN_REQUIRED_EVENT, () => changeSession(true));
window.addEventListener("storage", (event) => {
  if (event.key !== logoutStorageKey || !event.newValue) return;
  const id = Number(event.newValue.split(":")[0]);
  if (Number.isSafeInteger(id)) clearDraft(id);
  if (previousId === id) changeSession(false);
});
