// 화면의 내용을 통째로 바꾸는 서류철 모양 탭입니다. (고민 목록의 진행 중, 끝난 사건)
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
      className="flex gap-2 border-b-3 border-ink"
    >
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`-mb-[3px] rounded-t-[12px] border-3 border-ink px-5 py-2 font-title text-[21px] leading-7 ${
              isSelected
                ? "border-b-white bg-white"
                : "bg-disabled text-ink-soft hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
