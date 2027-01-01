import type { Side } from "@/lib/concerns";
import { toPercent } from "@/lib/trial";
import { Locked } from "./locked";

const barColors: Record<Side, string> = {
  A: "bg-side-a",
  NEITHER: "bg-neither",
  B: "bg-side-b",
};

// 배심원의 선택을 보여 주는 한 줄 막대입니다. 왼쪽부터 A, 둘 다 아니다, B 순서입니다.
export function JuryBar({ votes }: { votes: Record<Side, number> }) {
  const total = votes.A + votes.B + votes.NEITHER;
  const percentA = toPercent(votes.A, total);
  const percentB = toPercent(votes.B, total);
  const percentNeither = toPercent(votes.NEITHER, total);
  const sides: Side[] = ["A", "NEITHER", "B"];

  return (
    <div className="flex flex-col gap-2 font-bold">
      <div className="flex justify-between text-[19px] leading-7">
        <span className="text-side-a-text">A {percentA}%</span>
        <span className="text-side-b-text">B {percentB}%</span>
      </div>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-lg">
        {sides
          .filter((side) => votes[side] > 0)
          .map((side) => (
            <div
              key={side}
              className={barColors[side]}
              style={{ flexGrow: votes[side], flexBasis: 0 }}
            />
          ))}
      </div>
      <div className="flex justify-between text-sm leading-[21px]">
        <span className="text-side-a-text">{votes.A}표</span>
        <span className="text-ink-soft">
          둘 다 아니다 {percentNeither}% · {votes.NEITHER}표
        </span>
        <span className="text-side-b-text">{votes.B}표</span>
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
          <div className="flex h-4 gap-0.5 overflow-hidden rounded-lg">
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
