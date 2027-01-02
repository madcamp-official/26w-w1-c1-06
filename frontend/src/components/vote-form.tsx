import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError, vote } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { maxLengths, type CaseDetail, type Choice } from "@/lib/types";
import { Button, ButtonLink } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import { ErrorText, Field } from "./field";

const selectedStyles: Record<Choice, string> = {
  A: "bg-side-a-soft",
  B: "bg-side-b-soft",
  NEITHER: "bg-neither-soft",
};

const choiceStyle =
  "rounded-[10px] border-2 border-ink px-4 py-3.5 leading-[27px] font-bold";

type Options = Pick<CaseDetail, "optionA" | "optionB">;

function getChoices(concern: Options): { value: Choice; label: string }[] {
  return [
    { value: "A", label: `A · ${concern.optionA}` },
    { value: "B", label: `B · ${concern.optionB}` },
    { value: "NEITHER", label: "둘 다 아니다" },
  ];
}

// 로그인 전에 보이는 모습입니다. 선택지는 흐리게 보이고 누를 수 없습니다.
export function VotePreview({
  concern,
  loginPath,
}: {
  concern: CaseDetail;
  loginPath: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-title text-2xl leading-8">
        배심원님, 누구 말이 맞아요?
      </h2>
      <div
        inert
        aria-hidden
        className="flex flex-col my-3 gap-[calc(14px*2/3)] opacity-45 select-none"
      >
        {getChoices(concern).map((choice) => (
          <div key={choice.value} className={choiceStyle}>
            {choice.label}
          </div>
        ))}
      </div>
      <ButtonLink to={loginPath}>로그인하고 투표하기</ButtonLink>
      <p className="text-sm leading-[22px] text-ink-soft">
        로그인하면 바로 투표할 수 있어요.
      </p>
    </div>
  );
}

// 선택지 셋 중 하나를 고르는 칸입니다. 모의 재판에서도 씁니다.
export function ChoiceFields({
  title,
  options,
  choice,
  onChoice,
  opinion,
  onOpinion,
}: {
  title: string;
  options: Options;
  choice: Choice | null;
  onChoice: (choice: Choice) => void;
  opinion: string;
  onOpinion: (opinion: string) => void;
}) {
  const isNeither = choice === "NEITHER";

  return (
    <>
      <fieldset className="flex min-w-0 flex-col gap-3.5">
        <legend className="mb-6 font-title text-2xl leading-8">
          {isNeither ? "그럼 어떻게 하면 좋을까요?" : title}
        </legend>
        {isNeither && (
          <p className="leading-[27px] text-ink-soft">
            의견을 꼭 적어야 투표할 수 있어요.
          </p>
        )}
        <div className="flex flex-col gap-[calc(14px*2/3)]">
          {getChoices(options).map(({ value, label }) => (
            <label
              key={value}
              className={`cursor-pointer ${choiceStyle} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-side-a ${
                choice === value
                  ? selectedStyles[value]
                  : "bg-white hover:bg-surface"
              }`}
            >
              <input
                type="radio"
                name="choice"
                value={value}
                checked={choice === value}
                onChange={() => onChoice(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {choice && (
        <div className="mt-2 flex flex-col gap-2">
          <Field
            label={isNeither ? "내 의견 (필수)" : "내 의견 (선택)"}
            rows={3}
            value={opinion}
            onChange={onOpinion}
            placeholder={
              isNeither
                ? "예: 서로 조금씩 양보하면 어떨까요?"
                : "조건이나 이유가 있다면 적어 주세요 (선택)"
            }
            maxLength={maxLengths.comment}
          />
          <p className="text-sm leading-[22px] text-ink-soft">
            의견은 최종 판결에 참고되고, 마감 후 별명 없이 공개될 수 있어요.
          </p>
        </div>
      )}
    </>
  );
}

// 고른 선택지를 색이 있는 상자로 보여 줍니다.
export function SelectedChoice({
  options,
  choice,
  opinion,
}: {
  options: Options;
  choice: Choice;
  opinion: string;
}) {
  const selected = getChoices(options).find(({ value }) => value === choice);

  return (
    <div className={`${choiceStyle} ${selectedStyles[choice]}`}>
      <p>{selected?.label}</p>
      {opinion && (
        <p className="font-normal whitespace-pre-line">{opinion}</p>
      )}
    </div>
  );
}

export function VoteForm({ concern }: { concern: CaseDetail }) {
  const queryClient = useQueryClient();
  const caseKey = ["case", concern.id];
  const [choice, setChoice] = useState<Choice | null>(null);
  const [opinion, setOpinion] = useState("");
  const [showError, setShowError] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const isNeither = choice === "NEITHER";
  const needsOpinion = isNeither && opinion.trim() === "";

  const save = useMutation({
    mutationFn: (selected: Choice) =>
      vote(concern.id, {
        choice: selected,
        opinion: opinion.trim() || undefined, // 비워 두면 보내지 않습니다.
      }),
    // 투표한 뒤의 고민이 답으로 옵니다. 배심원석이 결과로 바뀌면서 확인 창도 사라집니다.
    onSuccess: (voted) => {
      queryClient.setQueryData(caseKey, voted);
      showToast("투표했어요. 배심원들의 선택을 확인해 보세요.");
      return queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
    // 그사이 마감됐거나 로그인이 풀렸을 수 있어 고민을 다시 불러옵니다.
    onError: (error) => {
      if (error instanceof ApiError &&
          (error.code === "VOTING_CLOSED" || error.code === "ALREADY_VOTED")) {
        setIsConfirming(false);
        showToast(error.message, true);
        void queryClient.invalidateQueries({ queryKey: ["cases"] });
      }
      return queryClient.invalidateQueries({ queryKey: caseKey, exact: true });
    },
  });

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!choice) {
      setShowError(true);
      return;
    }
    save.reset();
    setIsConfirming(true);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <ChoiceFields
        title="배심원님, 누구 말이 맞아요?"
        options={concern}
        choice={choice}
        onChoice={setChoice}
        opinion={opinion}
        onOpinion={setOpinion}
      />
      {showError && !choice && <ErrorText>하나를 골라 주세요.</ErrorText>}

      <Button type="submit" className="mt-3" disabled={needsOpinion}>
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
          confirmText={save.isPending ? "투표하는 중" : "투표하기"}
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => save.mutate(choice)}
          isBusy={save.isPending}
          error={save.error?.message}
        >
          <SelectedChoice
            options={concern}
            choice={choice}
            opinion={opinion.trim()}
          />
        </ConfirmDialog>
      )}
    </form>
  );
}
