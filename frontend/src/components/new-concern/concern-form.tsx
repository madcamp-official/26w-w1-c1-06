import { ReviewProgress } from "../status-messages";
import { useState } from "react";
import type { ConcernDraft } from "@/lib/draft";
import { isSameOption, sameOptionError } from "@/lib/draft";
import { categories, categoryLabels, maxLengths } from "@/lib/types";
import { Button } from "../button";
import { ConfirmDialog } from "../confirm-dialog";
import { ErrorText, Field } from "../field";
import { PageTitle } from "../page-main";
import { Pills } from "../pills";

const categoryOptions = categories.map((value) => ({
  value,
  label: categoryLabels[value],
}));

// 비워 둔 선택지에 따라 AI가 무엇을 할지 알려 줍니다.
function getOptionHint({ optionA, optionB }: ConcernDraft): string {
  const hasA = optionA.trim() !== "";
  const hasB = optionB.trim() !== "";
  if (hasA && hasB) {
    return "둘 다 직접 썼어요. AI가 고치지 않고 그대로 올려요.";
  }
  if (hasA || hasB) {
    return `선택지 ${hasA ? "B" : "A"}는 비어 있어서 AI가 제안해요.`;
  }
  return "둘 다 비어 있어서 AI가 두 입장으로 나눠 제안해요.";
}

export function ConcernForm({
  draft,
  onChange,
  onSubmit,
  onClear,
  isRestored,
  isChecking,
  error,
}: {
  draft: ConcernDraft;
  onChange: (draft: ConcernDraft) => void;
  onSubmit: () => void;
  onClear: () => void;
  isRestored: boolean; // 저장해 둔 내용을 불러왔는지
  isChecking: boolean;
  error: string;
}) {
  const [showErrors, setShowErrors] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const errors = {
    category: draft.category ? "" : "카테고리를 골라 주세요.",
    title: draft.title.trim() ? "" : "제목을 적어 주세요.",
    body: draft.body.trim() ? "" : "고민 내용을 적어 주세요.",
    options: isSameOption(draft.optionA, draft.optionB) ? sameOptionError : "",
  };

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isChecking) return;
    if (Object.values(errors).some(Boolean)) {
      setShowErrors(true);
      return;
    }
    onSubmit();
  }

  return (
    <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-5">
        <PageTitle>고민 접수</PageTitle>

        <fieldset disabled={isChecking} className="flex min-w-0 flex-col gap-5">
          {isRestored && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[14px] border-3 border-ink bg-surface px-5 py-3.5 leading-[27px]">
              <p>쓰던 내용을 불러왔어요.</p>
              <button
                type="button"
                className="font-bold underline underline-offset-4"
                onClick={() => setIsClearing(true)}
              >
                지우고 새로 쓰기
              </button>
            </div>
          )}
          {isClearing && (
            <ConfirmDialog
              title="쓰던 내용을 지울까요?"
              description="지우면 되돌릴 수 없어요."
              cancelText="계속 쓰기"
              confirmText="지우기"
              onCancel={() => setIsClearing(false)}
              onConfirm={() => {
                onClear();
                setShowErrors(false);
                setIsClearing(false);
              }}
            />
          )}

          <div className="flex flex-col gap-[7px]">
            <p className="text-[15px] leading-6 font-bold">카테고리</p>
            <Pills
              label="카테고리"
              options={categoryOptions}
              selected={draft.category}
              onSelect={(category) => onChange({ ...draft, category })}
            />
            {showErrors && errors.category && (
              <ErrorText>{errors.category}</ErrorText>
            )}
          </div>

          <Field
            label="제목"
            value={draft.title}
            onChange={(title) => onChange({ ...draft, title })}
            placeholder="한 줄로 적어 주세요"
            maxLength={maxLengths.title}
            error={showErrors ? errors.title : ""}
          />
          <Field
            label="고민 내용"
            rows={6}
            value={draft.body}
            onChange={(body) => onChange({ ...draft, body })}
            placeholder="무슨 일이 있었는지 적어 주세요. 실명이나 연락처는 적지 마세요."
            maxLength={maxLengths.body}
            error={showErrors ? errors.body : ""}
          />

          <div className="flex flex-col gap-[7px]">
            <p className="text-[15px] leading-6 font-bold">선택지</p>
            <p className="text-[15px] leading-6 text-ink-soft">
              둘 다 써도, 하나만 써도, 비워 둬도 돼요.{" "}
              <span aria-live="polite" className="font-bold text-ink">
                {getOptionHint(draft)}
              </span>
            </p>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="rounded-[14px] border-3 border-ink bg-side-a-soft p-[18px]">
              <Field
                label="선택지 A (안 써도 돼요)"
                rows={2}
                value={draft.optionA}
                onChange={(optionA) => onChange({ ...draft, optionA })}
                placeholder="예: 이름을 뺀다"
                maxLength={maxLengths.option}
              />
            </div>
            <div className="rounded-[14px] border-3 border-ink bg-side-b-soft p-[18px]">
              <Field
                label="선택지 B (안 써도 돼요)"
                rows={2}
                value={draft.optionB}
                onChange={(optionB) => onChange({ ...draft, optionB })}
                placeholder="예: 이름을 남긴다"
                maxLength={maxLengths.option}
              />
            </div>
          </div>

          {showErrors && errors.options && (
            <ErrorText>{errors.options}</ErrorText>
          )}

          {error && <ErrorText>{error}</ErrorText>}
          {isChecking && (
            <ReviewProgress>고민을 살펴보고 있어요.</ReviewProgress>
          )}
          <Button type="submit" disabled={isChecking} className="w-[180px]">
            {isChecking ? "확인하는 중" : "고민 접수하기"}
          </Button>
        </fieldset>
      </form>

      <aside className="flex flex-col gap-3 rounded-[14px] border-3 border-ink bg-surface p-[22px] text-[15px] leading-6">
        <h2 className="font-title text-2xl leading-8">
          접수하면 이렇게 돼요
        </h2>
        <p>
          선택지를 직접 쓰면 AI가 고치지 않아요. 비워 두면 AI가 제안해요. 재판을
          열기 전에는 둘 다 수정할 수 있어요.
        </p>
        <p>고민은 AI 검사를 위해 Google Gemini로 전송돼요.</p>
        <p>
          24시간 뒤에 표를 집계해요. 0표면 12시간 한 번, 동점이면 공개 후 최대 72시간까지 12시간씩 연장해요.
        </p>
        <p>내 고민에는 내가 투표할 수 없어요.</p>
        <p>법적·윤리적으로 문제가 될 수 있는 고민은 접수되지 않아요.</p>
      </aside>
    </div>
  );
}
