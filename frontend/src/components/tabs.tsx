// 화면의 내용을 통째로 바꾸는 밑줄 탭입니다. (고민 목록의 재판 중, 끝난 재판)
export function Tabs<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-6 border-b border-line"
    >
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`-mb-px border-b-[3px] py-2.5 text-[19px] leading-7 font-bold ${
              isSelected
                ? "border-ink"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
