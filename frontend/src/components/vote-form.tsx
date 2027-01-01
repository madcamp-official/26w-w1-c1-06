import { useState } from "react";
import type { Concern, Side } from "@/lib/concerns";
import { vote } from "@/lib/store";
import { Button, ButtonLink } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import { ErrorText, Field } from "./field";

const selectedStyles: Record<Side, string> = {
  A: "border-side-a bg-side-a-soft",
  B: "border-side-b bg-side-b-soft",
  NEITHER: "border-ink bg-neither-soft",
};

const choiceStyle =
  "rounded-[13px] border-2 px-4 py-3.5 leading-[27px] font-bold";

function getChoices(concern: Concern): { value: Side; label: string }[] {
  return [
    { value: "A", label: `A · ${concern.optionA}` },
    { value: "B", label: `B · ${concern.optionB}` },
    { value: "NEITHER", label: "둘 다 아니다" },
  ];
}

// 로그인 전에 보이는 모습입니다. 선택지는 흐리게 보이고 누를 수 없습니다.
export function VotePreview({
  concern,
  loginHref,
}: {
  concern: Concern;
  loginHref: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[19px] leading-7 font-bold">
        배심원님, 누구 말이 맞아요?
      </h2>
      <div
        inert
        aria-hidden
        className="flex flex-col gap-[9px] opacity-45 select-none"
      >
        {getChoices(concern).map((choice) => (
          <div key={choice.value} className={`border-line ${choiceStyle}`}>
            {choice.label}
          </div>
        ))}
      </div>
      <ButtonLink to={loginHref}>로그인하고 투표하기</ButtonLink>
      <p className="text-sm leading-[22px] text-ink-soft">
        로그인하면 바로 투표할 수 있어요.
      </p>
    </div>
  );
}

export function VoteForm({ concern }: { concern: Concern }) {
  const [side, setSide] = useState<Side | null>(null);
  const [opinion, setOpinion] = useState("");
  const [showError, setShowError] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");

  const isNeither = side === "NEITHER";
  const needsOpinion = isNeither && opinion.trim() === "";

  const choice = getChoices(concern).find(({ value }) => value === side);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!side) {
      setShowError(true);
      return;
    }
    setStatus("idle");
    setIsConfirming(true);
  }

  // 성공하면 배심원석이 결과 카드로 바뀌면서 확인 창도 함께 사라집니다.
  async function handleConfirm() {
    if (!side) return;
    setStatus("saving");
    try {
      await vote(concern.id, side, opinion.trim());
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-[9px]">
        <legend className="mb-3 text-[19px] leading-7 font-bold">
          {isNeither
            ? "그럼 어떻게 하면 좋을까요?"
            : "배심원님, 누구 말이 맞아요?"}
        </legend>
        {isNeither && (
          <p className="leading-[27px] text-ink-soft">
            의견을 꼭 적어야 투표할 수 있어요.
          </p>
        )}
        {getChoices(concern).map((choice) => (
          <label
            key={choice.value}
            className={`cursor-pointer ${choiceStyle} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-side-a ${
              side === choice.value
                ? selectedStyles[choice.value]
                : "border-line bg-white hover:border-line-strong"
            }`}
          >
            <input
              type="radio"
              name="side"
              value={choice.value}
              checked={side === choice.value}
              onChange={() => setSide(choice.value)}
              className="sr-only"
            />
            {choice.label}
          </label>
        ))}
      </fieldset>

      {isNeither && (
        <Field
          label="내 의견 (필수)"
          rows={3}
          value={opinion}
          onChange={setOpinion}
          placeholder="예: 서로 조금씩 양보하면 어떨까요?"
          maxLength={200}
        />
      )}
      {showError && !side && <ErrorText>하나를 골라 주세요.</ErrorText>}

      <Button type="submit" disabled={needsOpinion}>
        {needsOpinion ? "의견을 적어 주세요" : "투표하기"}
      </Button>
      <p className="text-sm leading-[22px] text-ink-soft">
        한 번 투표하면 바꿀 수 없어요.
      </p>

      {isConfirming && choice && (
        <ConfirmDialog
          title="이대로 투표할까요?"
          description="투표한 뒤에는 바꿀 수 없어요."
          cancelText="다시 고르기"
          confirmText={status === "saving" ? "투표하는 중" : "투표하기"}
          onCancel={() => setIsConfirming(false)}
          onConfirm={handleConfirm}
          isBusy={status === "saving"}
          error={
            status === "failed"
              ? "투표하지 못했어요. 다시 시도해 주세요."
              : ""
          }
        >
          <div className={`${choiceStyle} ${selectedStyles[choice.value]}`}>
            <p>{choice.label}</p>
            {isNeither && (
              <p className="font-normal whitespace-pre-line">
                {opinion.trim()}
              </p>
            )}
          </div>
        </ConfirmDialog>
      )}
    </form>
  );
}
