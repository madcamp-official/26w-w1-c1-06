// 둘 중 하나를 고르는 작은 스위치입니다. (고민 목록의 정렬)
export function Segment<T extends string>({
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
      className="inline-flex overflow-hidden rounded-[12px] border-3 border-ink bg-ink"
    >
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`min-h-10 px-[15px] text-[15px] whitespace-nowrap ${
              isSelected
                ? "bg-ink font-bold text-white"
                : "bg-white font-medium hover:bg-surface"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
