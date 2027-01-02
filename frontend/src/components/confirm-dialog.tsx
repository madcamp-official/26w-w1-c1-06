import { useEffect, useRef } from "react";
import { Button } from "./button";
import { ErrorText } from "./field";

// 되돌릴 수 없는 일을 하기 전에 한 번 더 묻는 창입니다. 화면에 그려지면 바로 열립니다.
export function ConfirmDialog({
  title,
  description,
  children,
  cancelText,
  confirmText,
  onCancel,
  onConfirm,
  isBusy = false,
  error,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
  cancelText: string;
  confirmText: string;
  onCancel: () => void;
  onConfirm: () => void;
  isBusy?: boolean;
  error?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // showModal로 열어야 뒤 화면을 누를 수 없고 Esc 키로 닫을 수 있습니다.
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onCancel();
      }}
      className="m-auto w-[calc(100%-48px)] max-w-[440px] rounded-[14px] border-3 border-ink bg-white p-4 sm:p-7 text-ink shadow-card backdrop:bg-ink/45"
    >
      <div className="flex flex-col gap-3.5">
        <h2 className="font-title text-[28px] leading-9">{title}</h2>
        {children}
        <p className="leading-[27px] text-ink-soft">{description}</p>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="mt-1 flex gap-2.5 max-[420px]:flex-col">
          <Button
            variant="light"
            className="min-[420px]:flex-1"
            disabled={isBusy}
            onClick={onCancel}
          >
            {cancelText}
          </Button>
          <Button className="min-[420px]:flex-1" disabled={isBusy} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
