import { QueryClient } from "@tanstack/react-query";
import { LOGIN_REQUIRED_EVENT } from "./api";
import { userKey } from "./use-user";

// 서버에서 받은 데이터를 기억해 두는 곳입니다.
// 뒤로 가면 기억해 둔 내용을 바로 보여 주고, 그사이 바뀐 것을 다시 받아 옵니다.
export const queryClient = new QueryClient({
  defaultOptions: {
    // 실패하면 바로 "다시 시도하기"를 보여 줍니다.
    queries: { retry: false },
  },
});

// 쓰는 도중에 로그인이 풀렸으면 로그인 전 화면으로 바꿉니다.
window.addEventListener(LOGIN_REQUIRED_EVENT, () => {
  queryClient.setQueryData(userKey, { user: null });
});
