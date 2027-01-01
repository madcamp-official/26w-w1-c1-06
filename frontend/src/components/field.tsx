const inputStyle =
  "w-full rounded-[13px] border border-line-strong bg-white px-3.5 py-3 leading-[27px] placeholder:text-ink-soft";

// 이름표가 붙은 입력칸입니다. rows를 넘기면 여러 줄 입력칸이 됩니다.
export function Field({
  label,
  hideLabel = false,
  error,
  rows,
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  label: string;
  hideLabel?: boolean;
  error?: string;
  rows?: number;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const shared = {
    value,
    placeholder,
    maxLength,
    "aria-invalid": Boolean(error),
  };

  return (
    <label className="flex w-full flex-col gap-[7px]">
      <span
        className={
          hideLabel ? "sr-only" : "text-[15px] leading-6 font-bold"
        }
      >
        {label}
      </span>
      {rows ? (
        <textarea
          {...shared}
          rows={rows}
          className={`${inputStyle} resize-none`}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          {...shared}
          className={inputStyle}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </label>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <span role="alert" className="text-sm leading-[22px] text-stamp">
      {children}
    </span>
  );
}
