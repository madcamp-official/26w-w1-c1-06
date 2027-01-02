import { categoryColors } from "@/lib/category-colors";
import { categoryLabels, type Category, type Choice } from "@/lib/types";

// 글자가 들어가는 둥근 표시의 공통 모양입니다.
export function Chip({
  children,
  className = "bg-ink text-white",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full border-2 border-ink px-3 py-[3px] text-sm leading-[21px] font-bold whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

export function CategoryChip({ category }: { category: Category }) {
  return (
    <Chip className={categoryColors[category]}>{categoryLabels[category]}</Chip>
  );
}

export function ChoiceChip({ choice }: { choice: Choice }) {
  if (choice === "A")
    return <Chip className="bg-side-a-soft">A 편</Chip>;
  if (choice === "B")
    return <Chip className="bg-side-b-soft">B 편</Chip>;
  return <Chip className="bg-neither-soft">둘 다 아니다</Chip>;
}
