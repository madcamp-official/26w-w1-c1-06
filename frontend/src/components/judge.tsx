import { judges } from "@/lib/judges";

type Side = "A" | "B";

export function JudgeImage({ side, width }: { side: Side; width: number }) {
  return (
    <img
      src={judges[side].image}
      alt=""
      width={width}
      height={Math.round((width * 320) / 288)}
      className="shrink-0"
    />
  );
}

// 재판관의 이름표
export function JudgeName({ side }: { side: Side }) {
  const { name, nameColor } = judges[side];
  return (
    <p
      className={`rounded-[7px] border-3 border-ink px-4 py-1 font-title text-2xl leading-8 whitespace-nowrap text-white ${nameColor}`}
    >
      {name}
    </p>
  );
}

// 재판관의 말풍선
export function JudgeLine({ side }: { side: Side }) {
  return (
    <p className="relative rounded-[13px] border-3 border-ink bg-white px-4 py-1.5 leading-[27px] font-bold whitespace-nowrap">
      {judges[side].line}
      <span
        aria-hidden
        className="absolute -bottom-[11px] left-1/2 size-[18px] -translate-x-1/2 rotate-45 border-r-3 border-b-3 border-ink bg-white"
      />
    </p>
  );
}

// 파랑과 주황으로 나뉜 법정입니다. 가운데에 children이 놓입니다. (홈, 로그인)
export function Court({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative border-b-4 border-ink bg-linear-to-r from-side-a-soft from-50% to-side-b-soft to-50%">
      <div
        aria-hidden
        className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-ink"
      />
      <div className="relative mx-auto flex min-h-[486px] max-w-[1280px] justify-center gap-6 px-6 lg:justify-between">
        <StandingJudge side="A" />
        <div className="w-full max-w-[570px] self-center pt-[52px] pb-[60px]">
          {children}
        </div>
        <StandingJudge side="B" />
      </div>
    </div>
  );
}

// 좁은 화면에서는 숨깁니다.
function StandingJudge({ side }: { side: Side }) {
  return (
    <div className="hidden w-64 shrink-0 flex-col items-center justify-between pt-[34px] lg:flex">
      <JudgeLine side={side} />
      <div className="relative">
        <JudgeImage side={side} width={256} />
        <div className="absolute inset-x-0 bottom-5 flex justify-center">
          <JudgeName side={side} />
        </div>
      </div>
    </div>
  );
}
