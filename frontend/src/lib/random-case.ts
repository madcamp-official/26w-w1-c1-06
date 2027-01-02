import { ApiError, getCase, getCases, USE_MOCK } from "./api";
import type { CaseCard, Category } from "./types";

export function assignmentHistory(userId: number) {
  const key = `assigned-cases-${USE_MOCK ? "mock" : "real"}-${userId}`;
  let ids = new Set<number>();
  try {
    ids = new Set(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
  } catch {
    // 저장이 차단된 탭에서도 배정은 가능합니다.
  }
  return {
    ids,
    save() {
      try {
        sessionStorage.setItem(key, JSON.stringify([...ids]));
      } catch {
        // 현재 사건과 이미 투표한 사건은 저장 여부와 관계없이 제외합니다.
      }
    },
  };
}

function weight(item: CaseCard, now: number) {
  const remaining = Date.parse(item.closesAt) - now;
  if (!(remaining > 0)) return 0;
  const base = item.voteCount === 0 ? 3 : item.voteCount < 5 ? 2 : 1;
  return base * (remaining < 3_600_000 ? 2 : 1) * (item.extended ? 2 : 1);
}

function draw(items: CaseCard[]) {
  const now = Date.now();
  const total = items.reduce((sum, item) => sum + weight(item, now), 0);
  let ticket = Math.random() * total;
  return items.findIndex((item) => {
    ticket -= weight(item, now);
    return ticket < 0;
  });
}

export async function assignCase(
  category: Category | null,
  excluded: Set<number>,
  signal: AbortSignal,
) {
  // 최신순으로 전체 페이지를 훑어 투표가 적은 사건도 후보에 넣습니다.
  const candidates = new Map<number, CaseCard>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const { items, hasMore } = await getCases({ status: "open", sort: "latest", category }, page);
    for (const item of items) {
      if (item.status === "OPEN" && !item.isMine && !item.voted && !excluded.has(item.id)) {
        candidates.set(item.id, item);
      }
    }
    if (!hasMore || !items.length) break;
  }

  const pool = [...candidates.values()];
  while (pool.length) {
    signal.throwIfAborted();
    const index = draw(pool);
    if (index < 0) break;
    const [selected] = pool.splice(index, 1);
    try {
      const detail = await getCase(selected.id);
      if (detail.viewer.canVote && detail.status === "OPEN" && Date.parse(detail.closesAt) > Date.now()) {
        return detail;
      }
    } catch (error) {
      // 목록을 받는 사이 삭제된 사건만 건너뜁니다.
      if (!(error instanceof ApiError && error.code === "NOT_FOUND")) throw error;
    }
  }
  return null;
}
