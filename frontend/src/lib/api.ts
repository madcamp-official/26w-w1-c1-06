// 백엔드 API를 부르는 함수들입니다. 주소와 응답은 docs/api-spec.md를 따릅니다.
import type {
  CaseCard,
  CaseComment,
  CaseDetail,
  CaseListFilter,
  Choice,
  DraftInput,
  ReviewResult,
  User,
} from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

// 기본은 브라우저 안의 가짜 서버(mock/server.ts)가 모든 요청에 답합니다.
// .env.local에 VITE_USE_MOCK="false"를 적으면 아래 readyApis는 진짜 백엔드를 부릅니다.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

// 백엔드에 만들어진 API입니다. 새로 생길 때마다 한 줄씩 더하고, 나머지는 가짜 서버가 답합니다.
// 고민 조회, 투표, 댓글처럼 같은 고민을 다루는 API는 한꺼번에 더해야 번호가 어긋나지 않습니다.
const readyApis = [
  /^GET \/api\/me$/,
  /^POST \/api\/auth\/logout$/,
  /^POST \/api\/drafts(?:\/\d+\/(?:answer|publish))?$/,
];

const isReady = (method: string, path: string) =>
  !USE_MOCK && readyApis.some((api) => api.test(`${method} ${path}`));

// 실패한 요청입니다. 코드는 code로 구분하고, message는 화면에 그대로 보여 줍니다.
export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// 로그인이 풀린 것을 알게 되면 이 이름으로 알립니다. (use-user.ts에서 받습니다)
export const LOGIN_REQUIRED_EVENT = "login-required";

async function request<T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: object,
): Promise<T> {
  const real = isReady(method, path);
  const signal = AbortSignal.timeout(path.startsWith("/api/drafts") ? 90_000 : 12_000);
  try {
    let response: Response;
    if (real) {
      response = await fetch(`${API_URL}${path}`, {
        method, signal, credentials: "include",
        headers: body && { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
    } else {
      const { mockFetch } = await import("./mock/server");
      const account = USE_MOCK ? undefined : (await getMe()).user;
      response = await mockFetch(method, path, body, account);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      if (response.status === 401 || error?.code === "LOGIN_REQUIRED") {
        window.dispatchEvent(new Event(LOGIN_REQUIRED_EVENT));
      }
      throw new ApiError(error?.code ?? "UNKNOWN", error?.message ?? "요청을 처리하지 못했어요.");
    }
    return response.status === 204 ? (undefined as T) : await response.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal.aborted) {
      throw new ApiError("TIMEOUT", path.endsWith("/publish")
        ? "공개 결과를 확인하지 못했어요. 새로 접수하지 말고 같은 초안으로 다시 확인해 주세요."
        : "응답 시간이 길어졌어요. 잠시 후 다시 시도해 주세요.");
    }
    throw new ApiError("NETWORK", "연결하지 못했어요. 다시 시도해 주세요.");
  }
}

// 로그인
export const getMe = () => request<{ user: User | null }>("GET", "/api/me");
export const logout = () => request<void>("POST", "/api/auth/logout");

// 구글 로그인은 fetch가 아니라 화면 이동으로 엽니다. 끝나면 백엔드가 홈으로 돌려보냅니다.
export async function goToGoogleLogin() {
  if (USE_MOCK) {
    const { setMockLogin } = await import("./mock/server");
    setMockLogin(true);
    window.location.assign("/");
  } else {
    window.location.assign(`${API_URL}/api/auth/google`);
  }
}

// 고민 조회
export const getTodayCase = () =>
  request<{ item: CaseCard | null }>("GET", "/api/cases/today");
export const getTop10 = () =>
  request<{ items: CaseCard[] }>("GET", "/api/cases/top10");
export const getCase = (id: number) =>
  request<CaseDetail>("GET", `/api/cases/${id}`);
export const getMyCases = () =>
  request<{ items: CaseCard[] }>("GET", "/api/me/cases");
export const getMyVotes = () =>
  request<{ items: CaseCard[] }>("GET", "/api/me/votes");

export function getCases(
  { status, sort, category }: CaseListFilter,
  page: number,
) {
  const query = new URLSearchParams({ status, sort, page: String(page) });
  if (category) query.set("category", category);
  return request<{ items: CaseCard[]; hasMore: boolean }>(
    "GET",
    `/api/cases?${query}`,
  );
}

export const deleteCase = (id: number) =>
  request<void>("DELETE", `/api/cases/${id}`);

// 투표, 의견과 댓글
export const vote = (
  id: number,
  input: { choice: Choice; opinion?: string },
) => request<CaseDetail>("POST", `/api/cases/${id}/votes`, input);
export const getComments = (id: number) =>
  request<{ items: CaseComment[] }>("GET", `/api/cases/${id}/comments`);
export const addComment = (id: number, body: string) =>
  request<CaseComment>("POST", `/api/cases/${id}/comments`, { body });

// 고민 접수
export const submitDraft = (input: DraftInput) =>
  request<ReviewResult>("POST", "/api/drafts", input);
export const answerDraft = (draftId: number, answer: string) =>
  request<ReviewResult>("POST", `/api/drafts/${draftId}/answer`, { answer });
// 재판이 열리면 caseId가, 고친 선택지가 통과하지 못하면 검사 결과가 옵니다.
export const publishDraft = (
  draftId: number,
  options: { optionA: string; optionB: string },
) =>
  request<{ caseId: number } | ReviewResult>(
    "POST",
    `/api/drafts/${draftId}/publish`,
    options,
  );

// 연결 확인은 가짜 서버를 쓰지 않고 언제나 진짜 백엔드를 부릅니다.
export async function checkHealth() {
  // 백엔드 주소에 아직 /api가 붙지 않았으면 예전 주소로 확인합니다.
  let response = await fetch(`${API_URL}/api/health`, { signal: AbortSignal.timeout(12_000) });
  if (response.status === 404) response = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`연결 확인 실패 (${response.status})`);
}
