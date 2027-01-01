import { Chip } from "./chip";

// 제목, 설명, 버튼으로 상황을 알려 주는 카드입니다.
export function NoticeCard({
  chip,
  title,
  description,
  children,
}: {
  chip?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex w-full flex-col gap-3.5 rounded-[20px] border border-line bg-white p-6">
      {chip && (
        <div>
          <Chip>{chip}</Chip>
        </div>
      )}
      <h2 className="text-[19px] leading-7 font-bold">{title}</h2>
      <p className="leading-[27px] text-ink-soft">{description}</p>
      {children}
    </section>
  );
}
