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
      className="inline-flex rounded-[13px] bg-neither-soft p-1"
    >
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`min-h-10 rounded-[10px] px-[15px] text-[15px] whitespace-nowrap ${
              isSelected
                ? "bg-white font-bold shadow-[0_1px_4px_rgb(23_24_28/0.16)]"
                : "font-medium"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
