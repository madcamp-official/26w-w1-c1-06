import { useState } from "react";
import { categories, categoryLabels } from "@/lib/concerns";
import type { ConcernDraft } from "@/lib/draft";
import { Button } from "../button";
import { ConfirmDialog } from "../confirm-dialog";
import { ErrorText, Field } from "../field";
import { PageTitle } from "../page-main";
import { Pills } from "../pills";

const categoryOptions = categories.map((value) => ({
  value,
  label: categoryLabels[value],
}));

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
  };

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (errors.category || errors.title || errors.body) {
      setShowErrors(true);
      return;
    }
    onSubmit();
  }

  return (
    <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-5">
        <PageTitle>고민 접수</PageTitle>

        {isRestored && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl bg-surface px-5 py-3.5 leading-[27px]">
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
          maxLength={60}
          error={showErrors ? errors.title : ""}
        />
        <Field
          label="고민 내용"
          rows={6}
          value={draft.body}
          onChange={(body) => onChange({ ...draft, body })}
          placeholder="무슨 일이 있었는지 적어 주세요. 실명이나 연락처는 적지 마세요."
          maxLength={2000}
          error={showErrors ? errors.body : ""}
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="rounded-2xl bg-side-a-soft p-[18px]">
            <Field
              label="선택지 A (안 써도 돼요)"
              rows={2}
              value={draft.optionA}
              onChange={(optionA) => onChange({ ...draft, optionA })}
              placeholder="예: 이름을 뺀다"
              maxLength={40}
            />
          </div>
          <div className="rounded-2xl bg-side-b-soft p-[18px]">
            <Field
              label="선택지 B (안 써도 돼요)"
              rows={2}
              value={draft.optionB}
              onChange={(optionB) => onChange({ ...draft, optionB })}
              placeholder="예: 이름을 남긴다"
              maxLength={40}
            />
          </div>
        </div>

        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={isChecking} className="w-[180px]">
          {isChecking ? "확인하는 중" : "고민 접수하기"}
        </Button>
      </form>

      <aside className="flex flex-col gap-3 rounded-2xl bg-surface p-[22px] text-[15px] leading-6">
        <h2 className="text-[19px] leading-7 font-bold">
          접수하면 이렇게 돼요
        </h2>
        <p>
          선택지를 직접 쓰면 AI가 고치지 않아요. 비워 두면 AI가 제안해요. 재판을
          열기 전에는 둘 다 수정할 수 있어요.
        </p>
        <p>
          재판은 24시간 동안 열려요. 한 표도 없으면 24시간 한 번 더 열어요.
        </p>
        <p>내 고민에는 내가 투표할 수 없어요.</p>
        <p>법적·윤리적으로 문제가 될 수 있는 고민은 접수되지 않아요.</p>
      </aside>
    </div>
  );
}
