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
      className={`inline-block shrink-0 rounded-full px-[13px] py-1 text-sm leading-[21px] font-bold whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

// 카테고리 색을 바꾸려면 index.css의 "카테고리 칩" 색을 고치면 됩니다.
const categoryColors: Record<Category, string> = {
  LOVE: "bg-love-soft text-love-text",
  FRIEND: "bg-friend-soft text-friend-text",
  WORK: "bg-work-soft text-work-text",
  FAMILY: "bg-family-soft text-family-text",
};

export function CategoryChip({ category }: { category: Category }) {
  return (
    <Chip className={categoryColors[category]}>{categoryLabels[category]}</Chip>
  );
}

export function ChoiceChip({ choice }: { choice: Choice }) {
  if (choice === "A")
    return <Chip className="bg-side-a-soft text-side-a-text">A 편</Chip>;
  if (choice === "B")
    return <Chip className="bg-side-b-soft text-side-b-text">B 편</Chip>;
  return <Chip className="bg-neither-soft text-ink">둘 다 아니다</Chip>;
}
