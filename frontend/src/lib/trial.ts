// 재판 정보를 화면에 쓸 글자와 숫자로 바꾸는 계산입니다.
import type { CaseStatus, Choice, VoteCounts } from "./types";

export const voteKeys = { A: "a", NEITHER: "neither", B: "b" } as const;

// 표 수를 비율(%)로 바꿉니다.
export function toPercents(votes: VoteCounts): Record<Choice, number> {
  const total = votes.a + votes.b + votes.neither;
  const percent = (count: number) =>
    total === 0 ? 0 : Math.round((count / total) * 100);
  return {
    A: percent(votes.a),
    B: percent(votes.b),
    NEITHER: percent(votes.neither),
  };
}

type Trial = {
  status: CaseStatus;
  extended: boolean;
  voteCount: number;
  closesAt: string;
};

// 시간은 끝났지만 서버가 아직 결과를 정리하는 중입니다.
export function isClosing(trial: Trial, now: number): boolean {
  return trial.status === "OPEN" && now >= Date.parse(trial.closesAt);
}

// 마감 직후인 고민이 있으면 결과가 나올 때까지 10초마다 다시 불러옵니다.
export function getRefetchInterval(
  trials: Trial[],
  otherwise: number | false = false,
): number | false {
  const now = Date.now();
  return trials.some((trial) => isClosing(trial, now)) ? 10_000 : otherwise;
}

// 아직 한 표도 없어서 12시간을 연장한 재판입니다.
export function isWaiting(trial: Trial): boolean {
  return trial.status === "OPEN" && trial.extended && trial.voteCount === 0;
}

// 남은 시간 자리에 쓰는 글자입니다.
export function getStatusText(trial: Trial, now: number): string {
  if (trial.status === "CLOSED") return "판결 완료";
  if (trial.status === "DEFERRED") return "판결 불가";
  if (isClosing(trial, now)) return "결과를 정리하고 있어요";
  const remaining = formatTimeLeft(trial.closesAt, now);
  return trial.extended ? `연장 중 · ${remaining}` : remaining;
}

// 마감 시각을 "13시간 남음" 같은 글자로 바꿉니다.
export function formatTimeLeft(closesAt: string, now: number): string {
  const minutesLeft = Math.ceil((Date.parse(closesAt) - now) / (60 * 1000));
  if (minutesLeft < 60) return `${Math.max(1, minutesLeft)}분 남음`;
  return `${Math.floor(minutesLeft / 60)}시간 남음`;
}

// 예: 2027고민0013
export function toCaseNumber(id: number, createdAt: string): string {
  const year = new Date(createdAt).getFullYear();
  return `${year}고민${String(id).padStart(4, "0")}`;
}
