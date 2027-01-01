"use client";

// 백엔드가 생기기 전까지 쓰는 가짜 서버입니다.
// 데이터를 브라우저(localStorage)에 저장해서 새로고침해도 남고, 하루가 지나면 처음 상태로 돌아갑니다.
// API가 생기면 아래 함수들 안을 API 호출로 바꾸면 됩니다.
import { useSyncExternalStore } from "react";
import {
  createMockConcerns,
  defaultJudgeA,
  defaultJudgeB,
  MY_NAME,
  toCaseNumber,
  type Category,
  type Comment,
  type Concern,
  type Side,
} from "./concerns";
import { DAY, extendIfEmpty } from "./trial";

type Store = {
  createdAt: number;
  now: number;
  isLoggedIn: boolean;
  concerns: Concern[];
};

const STORAGE_KEY = "concern-court";

let store: Store | null = null;
const listeners = new Set<() => void>();

// 화면에서 데이터를 읽을 때 씁니다. 브라우저에서 준비되기 전에는 null입니다.
export function useStore(): Store | null {
  return useSyncExternalStore(subscribe, getStore, () => null);
}

export function login() {
  update((current) => ({ ...current, isLoggedIn: true }));
}

export function logout() {
  update((current) => ({ ...current, isLoggedIn: false }));
}

// "둘 다 아니다"의 의견은 댓글 목록에도 보입니다.
export function vote(id: number, side: Side, opinion: string) {
  updateConcern(id, (concern, now) => {
    if (concern.isMine || concern.myVote || now >= concern.endsAt) {
      return concern;
    }
    const voted = {
      ...concern,
      myVote: side,
      votes: { ...concern.votes, [side]: concern.votes[side] + 1 },
    };
    return side === "NEITHER" ? withComment(voted, opinion, now) : voted;
  });
}

export function addComment(id: number, text: string) {
  updateConcern(id, (concern, now) => withComment(concern, text, now));
}

export function createConcern(input: {
  category: Category;
  title: string;
  body: string;
  optionA: string;
  optionB: string;
}): number {
  const { concerns } = getStore();
  const id = Math.max(...concerns.map((concern) => concern.id)) + 1;

  update((current) => ({
    ...current,
    concerns: [
      ...current.concerns,
      {
        ...input,
        id,
        caseNumber: toCaseNumber(id, current.now),
        authorName: MY_NAME,
        judgeA: defaultJudgeA,
        judgeB: defaultJudgeB,
        votes: { A: 0, B: 0, NEITHER: 0 },
        commentCount: 0,
        comments: [],
        endsAt: current.now + DAY,
        extended: false,
        isMine: true,
        myVote: null,
      },
    ],
  }));
  return id;
}

function withComment(concern: Concern, text: string, now: number): Concern {
  const comment: Comment = {
    id: now,
    authorName: MY_NAME,
    side: concern.myVote,
    text,
  };
  return {
    ...concern,
    commentCount: concern.commentCount + 1,
    comments: [comment, ...concern.comments],
  };
}

function updateConcern(
  id: number,
  change: (concern: Concern, now: number) => Concern,
) {
  update((current) => ({
    ...current,
    concerns: current.concerns.map((concern) =>
      concern.id === id ? change(concern, current.now) : concern,
    ),
  }));
}

function update(change: (current: Store) => Store) {
  refresh(change);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 저장이 막힌 브라우저에서는 새로고침하면 처음 상태로 돌아갑니다.
  }
}

// 현재 시각을 맞추고, 연장할 고민을 연장한 뒤, 화면에 바뀌었다고 알립니다.
function refresh(change: (current: Store) => Store = (current) => current) {
  const now = Date.now();
  const next = change({ ...getStore(), now });
  store = {
    ...next,
    concerns: next.concerns.map((concern) => extendIfEmpty(concern, now)),
  };
  listeners.forEach((listener) => listener());
}

function getStore(): Store {
  store ??= loadStore();
  return store;
}

function loadStore(): Store {
  const now = Date.now();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Store;
      if (now - parsed.createdAt < DAY) {
        const concerns = parsed.concerns.map((c) => extendIfEmpty(c, now));
        return { ...parsed, now, concerns };
      }
    }
  } catch {
    // 읽을 수 없으면 새로 만듭니다.
  }
  return {
    createdAt: now,
    now,
    isLoggedIn: false,
    concerns: createMockConcerns(now),
  };
}

let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 남은 시간이 줄어들도록 30초마다 현재 시각을 다시 맞춥니다.
  timer ??= setInterval(() => refresh(), 30_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
