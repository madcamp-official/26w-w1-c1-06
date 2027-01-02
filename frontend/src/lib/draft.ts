// 접수 중인 고민을 브라우저에 잠시 저장합니다. 새로고침하거나 다른 화면에 다녀와도 남습니다.
// 이 탭(sessionStorage)에만 저장하므로 탭을 닫으면 사라집니다.
import { USE_MOCK } from "./api";
import type { Category } from "./types";

// 고민 접수 양식에 쓴 내용
export type ConcernDraft = {
  category: Category | null;
  title: string;
  body: string;
  optionA: string;
  optionB: string;
};

export type DraftOption = { text: string; isFromAi: boolean };

// AI 검사를 통과한 뒤 확인하는 선택지 두 개. draftId는 서버가 붙인 번호입니다.
export type CheckedOptions = {
  draftId: number;
  a: DraftOption;
  b: DraftOption;
};

// AI가 되물은 고민과 쓰던 답
export type Question = { draftId: number; answer: string };

// options는 선택지 확인 화면에서, question은 되묻기 화면에서만 있습니다.
type SavedDraft = {
  draft: ConcernDraft;
  options: CheckedOptions | null;
  question?: Question | null;
};

function storageKey(userId: number) {
  return `concern-draft-v3-${USE_MOCK ? "mock" : "real"}-${userId}`;
}

export const emptyDraft: ConcernDraft = {
  category: null,
  title: "",
  body: "",
  optionA: "",
  optionB: "",
};

export function isEmptyDraft(draft: ConcernDraft): boolean {
  return Object.values(draft).every((value) => !value);
}

// 글자까지 똑같은 선택지로는 투표할 수 없어서 보내기 전에 알려 줍니다.
export const sameOptionError = "A와 B를 서로 다르게 적어 주세요.";

export function isSameOption(a: string, b: string): boolean {
  return a.trim() !== "" && a.trim() === b.trim();
}

export function loadDraft(userId: number): SavedDraft {
  try {
    // 이전 공용 초안은 소유자를 알 수 없어 복구하지 않습니다.
    sessionStorage.removeItem("concern-draft-v2");
    const saved = sessionStorage.getItem(storageKey(userId));
    if (saved) return JSON.parse(saved) as SavedDraft;
  } catch {
    // 읽을 수 없으면 빈 양식으로 시작합니다.
  }
  return { draft: emptyDraft, options: null };
}

export function saveDraft(userId: number, saved: SavedDraft) {
  try {
    sessionStorage.setItem(storageKey(userId), JSON.stringify(saved));
  } catch {
    // 저장이 막힌 브라우저에서는 새로고침하면 사라집니다.
  }
}

export function clearDraft(userId: number) {
  try {
    sessionStorage.removeItem(storageKey(userId));
  } catch {
    // 저장이 막혀 있으면 지울 것도 없습니다.
  }
}
