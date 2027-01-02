import type { CaseComment } from "./types";

// 현재 API는 본문만 저장하므로 첫 줄로 같은 재판의 앞선 원댓글을 참조합니다.
export function replyPrefix(id: number) {
  return `↳ #${id} 답글\n`;
}

type Thread = { root: CaseComment; replies: CaseComment[] };

export function commentThreads(items: CaseComment[]) {
  const threads = new Map<number, Thread>();
  const ordered = [...items].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id,
  );
  for (const item of ordered) {
    const match = /^↳ #([1-9]\d*) 답글\n/.exec(item.body);
    const parent = match && threads.get(Number(match[1]));
    if (match && parent && item.body.slice(match[0].length).trim()) {
      parent.replies.push({ ...item, body: item.body.slice(match[0].length) });
    } else {
      threads.set(item.id, { root: item, replies: [] });
    }
  }
  return [...threads.values()];
}
