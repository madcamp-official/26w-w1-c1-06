// AI가 고민을 검토하는 과정을 흉내 냅니다. 실제로는 백엔드가 AI를 부릅니다.
import { mockRequest } from "./mock-request";

export type Review =
  | { result: "ready"; optionA: string; optionB: string } // 선택지 확인으로
  | { result: "ask"; question: string } // 되묻기
  | { result: "rejected" } // 반려
  | { result: "blocked" }; // 접수 불가

export type ReviewRequest = {
  title: string;
  body: string;
  optionA: string;
  optionB: string;
  answer?: string; // 되묻기에 대한 답. 아직 묻지 않았으면 undefined
};

const blockedWords = ["불법", "마약", "도박", "폭행", "협박", "몰카", "훔치"];

// 가짜 기준
// - 문제 되는 낱말이 있으면 접수 불가
// - 선택지가 비어 있고 내용이 20자보다 짧으면 되묻기
// - 되물은 답도 5자보다 짧으면 반려
export async function reviewConcern(request: ReviewRequest): Promise<Review> {
  await mockRequest("AI 검토");

  const { title, body, optionA, optionB, answer } = request;
  const everything = [title, body, optionA, optionB, answer].join(" ");

  if (blockedWords.some((word) => everything.includes(word))) {
    return { result: "blocked" };
  }

  const needsAi = !optionA || !optionB;
  if (needsAi && body.length < 20) {
    if (answer === undefined) {
      return {
        result: "ask",
        question:
          "두 입장으로 나누기에 정보가 조금 부족해요. 지금 어떤 두 가지 선택 사이에서 고민하고 있나요?",
      };
    }
    if (answer.length < 5) return { result: "rejected" };
  }

  // 직접 쓴 선택지는 그대로 두고 빈칸만 채웁니다.
  return {
    result: "ready",
    optionA: optionA || "내 생각대로 한다",
    optionB: optionB || "상대 이야기를 먼저 듣는다",
  };
}
