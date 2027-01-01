// 재판 규칙입니다. 화면과 상관없는 계산만 모아 두었습니다.
import type { Concern, Side } from "./concerns";

export const DAY = 24 * 60 * 60 * 1000;

// open: 투표 중 / decided: 판결 완료 / noVotes, tie: 판결 유예
export type TrialStatus = "open" | "decided" | "noVotes" | "tie";

export function countVotes({ votes }: Concern): number {
  return votes.A + votes.B + votes.NEITHER;
}

export function getStatus(concern: Concern, now: number): TrialStatus {
  if (now < concern.endsAt) return "open";
  if (countVotes(concern) === 0) return "noVotes";
  return getWinner(concern) ? "decided" : "tie";
}

// 가장 많은 표를 받은 선택입니다. 동점이면 null입니다.
export function getWinner({ votes }: Concern): Side | null {
  const sides: Side[] = ["A", "B", "NEITHER"];
  const most = Math.max(...sides.map((side) => votes[side]));
  const winners = sides.filter((side) => votes[side] === most);
  return winners.length === 1 ? winners[0] : null;
}

// 24시간 동안 0표였던 고민은 24시간을 한 번만 연장합니다.
export function extendIfEmpty(concern: Concern, now: number): Concern {
  const isEmpty = countVotes(concern) === 0;
  if (now < concern.endsAt || !isEmpty || concern.extended) return concern;
  return { ...concern, extended: true, endsAt: concern.endsAt + DAY };
}

export function getOption(concern: Concern, side: Side): string {
  if (side === "A") return concern.optionA;
  if (side === "B") return concern.optionB;
  return "둘 다 아니다";
}

export function toPercent(votes: number, total: number): number {
  return total === 0 ? 0 : Math.round((votes / total) * 100);
}

export function sortByVotes(concerns: Concern[]): Concern[] {
  return [...concerns].sort((a, b) => countVotes(b) - countVotes(a));
}
