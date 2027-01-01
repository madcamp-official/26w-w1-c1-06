import { JudgeImage, JudgeLine, JudgeName } from "./judge";

const colors = { A: "bg-side-a-soft", B: "bg-side-b-soft" };

// 재판관 한 명의 판결 카드입니다.
export function JudgeCard({
  side,
  option,
  opinion,
}: {
  side: "A" | "B";
  option: string;
  opinion: string;
}) {
  return (
    <section className="overflow-hidden rounded-[14px] border-3 border-ink bg-white shadow-card">
      <div
        className={`flex flex-col items-center gap-4 border-b-3 border-ink pt-4 ${colors[side]}`}
      >
        <JudgeLine side={side} />
        <div className="relative">
          <JudgeImage side={side} width={160} />
          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            <JudgeName side={side} />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 px-[22px] py-5">
        <h3 className="text-[19px] leading-7 font-bold">{option}</h3>
        <p className="leading-[27px]">{opinion}</p>
      </div>
    </section>
  );
}
