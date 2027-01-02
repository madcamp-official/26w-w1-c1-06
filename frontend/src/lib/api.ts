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
// .env.local에 VITE_USE_MOCK="false"를 적으면 모든 요청이 진짜 백엔드로 갑니다.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

// 백엔드에 만들어진 API입니다. 새로 생길 때마다 한 줄씩 더합니다.
// 진짜 고민과 가짜 고민은 번호가 달라서 섞지 않습니다. 여기 없는 기능은 화면에 "준비 중"으로 나옵니다.
const readyApis = [
  /^GET \/api\/me$/,
  /^GET \/api\/me\/cases$/,
  /^GET \/api\/me\/votes$/,
  /^DELETE \/api\/cases\/\d+$/,
  /^GET \/api\/cases\/top10$/,
  /^GET \/api\/cases\/today$/,
  /^POST \/api\/auth\/logout$/,
  /^POST \/api\/drafts(?:\/\d+\/(?:answer|publish))?$/,
  /^GET \/api\/cases(?:\?.*)?$/,
  /^GET \/api\/cases\/\d+$/,
  /^POST \/api\/cases\/\d+\/votes$/,
  /^(?:GET|POST) \/api\/cases\/\d+\/comments$/,
];

const isReady = (method: string, path: string) =>
  USE_MOCK || readyApis.some((api) => api.test(`${method} ${path}`));

// 아직 백엔드에 없을 수 있는 기능입니다. readyApis에 더하면 화면이 저절로 열립니다.
export const readyFeatures = {
  deleteCase: isReady("DELETE", "/api/cases/1"),
  myCases: isReady("GET", "/api/me/cases") && isReady("GET", "/api/me/votes"),
};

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
  if (!isReady(method, path)) {
    throw new ApiError("NOT_READY", "아직 준비 중인 기능이에요.");
  }
  const signal = AbortSignal.timeout(path.startsWith("/api/drafts") ? 90_000 : 12_000);
  try {
    let response: Response;
    if (!USE_MOCK) {
      response = await fetch(`${API_URL}${path}`, {
        method, signal, credentials: "include",
        headers: body && { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
    } else {
      const { mockFetch } = await import("./mock/server");
      response = await mockFetch(method, path, body);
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
const byVotes: CaseListFilter = { status: "open", sort: "votes", category: null };

// 홈 API가 아직 배포되지 않은 서버에서만 404를 처리합니다.
export async function getTodayCase(): Promise<{ item: CaseCard | null }> {
  try {
    return await request("GET", "/api/cases/today");
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return { item: null };
    throw error;
  }
}

export async function getTop10(): Promise<{ items: CaseCard[] }> {
  try {
    return await request("GET", "/api/cases/top10");
  } catch (error) {
    if (!(error instanceof ApiError && error.code === "NOT_FOUND")) throw error;
  }
  const first = await getCases(byVotes, 1);
  const second = first.hasMore ? await getCases(byVotes, 2) : null;
  return { items: [...first.items, ...(second?.items ?? [])].slice(0, 10) };
}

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

// 투표와 댓글
export const vote = (
  id: number,
  input: { choice: Choice; opinion?: string },
) => request<CaseDetail>("POST", `/api/cases/${id}/votes`, input);
export const getComments = (id: number) =>
  request<{ items: CaseComment[] }>("GET", `/api/cases/${id}/comments`);
// 답글이면 parentId에 원댓글의 번호를 넣습니다.
export const addComment = (
  id: number,
  input: { body: string; parentId?: number },
) => request<CaseComment>("POST", `/api/cases/${id}/comments`, input);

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
