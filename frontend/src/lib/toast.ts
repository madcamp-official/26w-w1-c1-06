// 화면 아래에 잠깐 나타났다 사라지는 안내입니다. 어디서든 showToast("...")로 띄웁니다.
import { useSyncExternalStore } from "react";

type Toast = { id: number; message: string; isError: boolean };

const SHOW_TIME = 4_000;

let current: Toast | null = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function change(toast: Toast | null) {
  current = toast;
  listeners.forEach((listener) => listener());
}

// 새 안내가 오면 앞의 안내를 바꿉니다.
export function showToast(message: string, isError = false) {
  clearTimeout(timer);
  change({ id: nextId++, message, isError });
  timer = setTimeout(() => change(null), SHOW_TIME);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useToast = () => useSyncExternalStore(subscribe, () => current);
