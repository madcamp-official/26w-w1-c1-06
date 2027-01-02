import type { CaseComment } from "./types";

// 답글을 원댓글 아래로 모읍니다. 순서는 API가 보낸 그대로(오래된 순)입니다.
export function commentThreads(items: CaseComment[]) {
  return items
    .filter((item) => item.parentId === null)
    .map((root) => ({
      root,
      replies: items.filter((item) => item.parentId === root.id),
    }));
}
