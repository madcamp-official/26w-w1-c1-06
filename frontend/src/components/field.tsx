import { useId } from "react";

// 접수 서버와 같은 형식을 입력 중에 확인합니다.
const personalInfo =
  /01\d[-.\s]?\d{3,4}[-.\s]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+|\d{6}[-\s]?[1-4]\d{6}/;

const inputStyle =
  "w-full rounded-[10px] border-2 border-ink bg-white px-3.5 py-3 leading-[27px] placeholder:text-ink-soft";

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
  const id = useId();
  const hasPersonalInfo = personalInfo.test(value);
  const nearLimit = maxLength !== undefined && value.length >= maxLength * 0.9;
  const shared = {
    id,
    "aria-describedby": `${id}-help`,
    value,
    placeholder,
    maxLength,
    "aria-invalid": Boolean(error),
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-[7px]">
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "text-[15px] leading-6 font-bold"}
      >
        {label}
      </label>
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
      <div id={`${id}-help`} className="flex flex-wrap items-start gap-x-2 gap-y-1 text-sm">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {error && <ErrorText>{error}</ErrorText>}
          <span role="status" className="empty:hidden rounded-md bg-white font-bold text-red-800">
            {hasPersonalInfo && "전화번호, 이메일, 주민등록번호처럼 보이는 내용이 있어요. 지우고 작성해 주세요."}
          </span>
        </div>
        {maxLength !== undefined && (
          <span
            className={`shrink-0 rounded-md px-1 tabular-nums ${
              nearLimit ? "bg-white font-bold text-red-800" : "text-ink"
            }`}
          >
            {value.length} / {maxLength}자
          </span>
        )}
      </div>
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <span role="alert" className="text-sm leading-[22px] text-stamp">
      {children}
    </span>
  );
}
