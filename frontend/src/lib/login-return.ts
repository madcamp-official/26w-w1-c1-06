// 구글 로그인은 다른 사이트에 갔다가 홈으로 돌아옵니다.
// 그래서 나가기 전에 보던 주소를 적어 두고, 돌아왔을 때 그 주소를 엽니다.
const STORAGE_KEY = "login-return";

// 우리 사이트 안의 주소만 씁니다.
export function toSafePath(path: string | null): string {
  return path && /^\/(?![/\\])/.test(path) ? path : "/";
}

export function saveReturnPath(path: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, path);
  } catch {
    // 저장이 막힌 브라우저에서는 홈으로 돌아옵니다.
  }
}

export function restoreReturnPath() {
  try {
    const path = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (path && window.location.pathname === "/") {
      window.history.replaceState(null, "", toSafePath(path));
    }
  } catch {
    // 읽을 수 없으면 홈에 머뭅니다.
  }
}
