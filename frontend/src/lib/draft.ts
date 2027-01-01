// 접수 중인 고민을 브라우저에 잠시 저장합니다. 새로고침하거나 다른 화면에 다녀와도 남습니다.
// 이 탭(sessionStorage)에만 저장하므로 탭을 닫으면 사라집니다.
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

// options는 선택지 확인 화면까지 갔을 때만 있습니다.
type SavedDraft = {
  draft: ConcernDraft;
  options: CheckedOptions | null;
};

const STORAGE_KEY = "concern-draft-v2";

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

export function loadDraft(): SavedDraft {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as SavedDraft;
  } catch {
    // 읽을 수 없으면 빈 양식으로 시작합니다.
  }
  return { draft: emptyDraft, options: null };
}

export function saveDraft(saved: SavedDraft) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // 저장이 막힌 브라우저에서는 새로고침하면 사라집니다.
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장이 막혀 있으면 지울 것도 없습니다.
  }
}
