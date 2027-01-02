import type { Category } from "./types";

// 카테고리 색을 바꾸려면 index.css의 "카테고리 칩" 색을 고치면 됩니다.
export const categoryColors: Record<Category, string> = {
  LOVE: "bg-love-soft",
  FRIEND: "bg-friend-soft",
  WORK: "bg-work-soft",
  FAMILY: "bg-family-soft",
};
