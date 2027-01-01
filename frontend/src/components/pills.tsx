// 여러 개 중 하나를 고르는 둥근 버튼 줄입니다. (카테고리, 내 활동 탭)
export function Pills<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { value: T; label: string }[];
  selected: T | null;
  onSelect: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`rounded-full border px-[17px] py-2 leading-[27px] ${
              isSelected
                ? "border-ink bg-ink font-bold text-white"
                : "border-line bg-white font-medium hover:bg-surface"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
