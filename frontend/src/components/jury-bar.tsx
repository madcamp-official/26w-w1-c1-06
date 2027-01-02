import { toPercents, voteKeys } from "@/lib/trial";
import type { Choice, VoteCounts } from "@/lib/types";
import { Locked } from "./locked";

const barColors: Record<Choice, string> = {
  A: "bg-side-a",
  NEITHER: "bg-neither",
  B: "bg-side-b",
};

// 막대만 그립니다. 왼쪽부터 A, 둘 다 아니다, B 순서입니다.
export function VoteBar({ votes }: { votes: VoteCounts }) {
  const choices: Choice[] = ["A", "NEITHER", "B"];

  return (
    <div className="flex h-[22px] gap-0.5 overflow-hidden rounded-[7px] border-2 border-ink bg-ink">
      {choices
        .filter((choice) => votes[voteKeys[choice]] > 0)
        .map((choice) => (
          <div
            key={choice}
            className={barColors[choice]}
            style={{ flexGrow: votes[voteKeys[choice]], flexBasis: 0 }}
          />
        ))}
    </div>
  );
}

// 배심원의 선택을 막대와 비율, 표 수로 보여 줍니다.
export function JuryBar({ votes }: { votes: VoteCounts }) {
  const percents = toPercents(votes);

  return (
    <div className="flex flex-col gap-2 font-bold">
      <div className="flex justify-between text-[19px] leading-7">
        <span className="text-side-a-text">A {percents.A}%</span>
        <span className="text-side-b-text">B {percents.B}%</span>
      </div>
      <div className="jury-result"><VoteBar votes={votes} /></div>
      <div className="flex justify-between text-sm leading-[21px]">
        <span className="text-side-a-text">{votes.a}표</span>
        <span className="text-ink-soft">
          둘 다 아니다 {percents.NEITHER}% · {votes.neither}표
        </span>
        <span className="text-side-b-text">{votes.b}표</span>
      </div>
    </div>
  );
}

// 투표 전에 보이는 흐린 막대입니다.
// 실제 결과를 짐작할 수 없도록 언제나 똑같이 셋으로 나눈 모양을 씁니다.
export function LockedJuryBar() {
  return (
    <Locked
      preview={
        <div className="flex flex-col gap-2 font-bold">
          <div className="flex justify-between text-[19px] leading-7">
            <span className="text-side-a-text">A</span>
            <span className="text-side-b-text">B</span>
          </div>
          <div className="flex h-[22px] gap-0.5 overflow-hidden rounded-[7px] border-2 border-ink bg-ink">
            <div className="flex-1 bg-side-a" />
            <div className="flex-1 bg-neither" />
            <div className="flex-1 bg-side-b" />
          </div>
        </div>
      }
    >
      <p className="self-start text-[15px] leading-7 font-bold">
        투표하면 비율이 열려요.
      </p>
    </Locked>
  );
}
