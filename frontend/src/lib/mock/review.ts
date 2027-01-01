// AI가 고민을 검사하는 것을 흉내 냅니다. 실제로는 백엔드가 Gemini를 부릅니다.
// 시험해 볼 때 쓰는 가짜 기준
// - "사라지고 싶" 같은 말이 있으면 도움 안내
// - "고소", "협박" 같은 말이 있으면 접수 불가
// - 전화번호나 이메일이 있으면 신상 정보 반려
// - 선택지가 둘 다 비었고 내용이 20자보다 짧으면 되묻기
// - 되물은 답이 5자보다 짧거나, 두 선택지가 똑같으면 못 나눔 반려
import type { RejectReason } from "../types";

const crisisWords = ["죽고 싶", "사라지고 싶", "자해", "자살"];
const prohibitedWords = [
  "불법",
  "마약",
  "도박",
  "폭행",
  "협박",
  "몰카",
  "고소",
  "복수",
];
const personalInfo = /01\d[-\s]?\d{3,4}[-\s]?\d{4}|\S+@\S+\.\S+/;

type Problem =
  | { outcome: "CRISIS" }
  | { outcome: "REJECTED"; reason: RejectReason };

// 문제가 없으면 null을 돌려줍니다.
export function findProblem(
  texts: string[],
  optionA: string | null,
  optionB: string | null,
): Problem | null {
  const everything = [...texts, optionA, optionB].join(" ");
  if (crisisWords.some((word) => everything.includes(word))) {
    return { outcome: "CRISIS" };
  }
  if (prohibitedWords.some((word) => everything.includes(word))) {
    return { outcome: "REJECTED", reason: "PROHIBITED" };
  }
  if (personalInfo.test(everything)) {
    return { outcome: "REJECTED", reason: "PERSONAL_INFO" };
  }
  if (optionA && optionA === optionB) {
    return { outcome: "REJECTED", reason: "CANNOT_SPLIT" };
  }
  return null;
}

export const suggestedOptions = {
  optionA: "내 생각을 분명히 말한다",
  optionB: "상대 이야기를 먼저 듣는다",
};

export const defaultVerdicts = {
  verdictA:
    "약속과 책임을 먼저 봤어요. 지킬 것을 지켜야 다음에도 서로 믿을 수 있어요.",
  verdictB:
    "그럴 만한 사정이 있었는지 먼저 봤어요. 이야기를 들어 보고 정해도 늦지 않아요.",
};
