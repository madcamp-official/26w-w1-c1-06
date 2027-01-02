// 목록에서는 카드 크기에 맞춰 크기만 줄입니다.
export function Stamp({
  children,
  compact = false,
}: {
  children: string;
  compact?: boolean;
}) {
  const size = compact
    ? "border-3 px-3 py-1.5 text-xl leading-7"
    : "decision-stamp border-4 px-[17px] py-2.5 text-[28px] leading-[34px]";
  return (
    <span className={`inline-block shrink-0 -rotate-8 rounded-md border-stamp bg-white font-stamp font-extrabold whitespace-nowrap text-stamp ${size}`}>
      {children}
    </span>
  );
}
