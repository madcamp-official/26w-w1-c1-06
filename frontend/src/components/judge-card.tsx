import { judges } from "@/lib/judges";
import { JudgeImage } from "./judge";

const styles = {
  A: { border: "border-side-a-soft", top: "bg-side-a-soft", text: "" },
  B: {
    border: "border-side-b-soft",
    top: "flex-row-reverse bg-side-b-soft",
    text: "text-right",
  },
};

// 재판관 한 명의 판결 카드입니다. A는 그림이 오른쪽, B는 왼쪽에 있습니다.
export function JudgeCard({
  side,
  option,
  opinion,
}: {
  side: "A" | "B";
  option: string;
  opinion: string;
}) {
  const judge = judges[side];
  const style = styles[side];

  return (
    <section
      className={`overflow-hidden rounded-[18px] border-2 bg-white ${style.border}`}
    >
      <div
        className={`flex items-end justify-between gap-2 px-5 pt-4 ${style.top}`}
      >
        <div className={`min-w-0 pb-[18px] font-bold ${style.text}`}>
          <p className={`text-[15px] leading-6 ${judge.textColor}`}>
            {judge.motto}
          </p>
          <p className="text-[19px] leading-7">{judge.name}</p>
        </div>
        <JudgeImage side={side} width={150} />
      </div>
      <div className="flex flex-col gap-2 px-[22px] py-5">
        <h3 className="text-[19px] leading-7 font-bold">{option}</h3>
        <p className="leading-[27px]">{opinion}</p>
      </div>
    </section>
  );
}
