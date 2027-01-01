// 본문의 너비와 여백을 모든 화면에서 똑같이 맞춥니다.
export function PageMain({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[1168px] flex-col gap-5 px-6 py-12">
      {children}
    </main>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-title text-[28px] leading-9">{children}</h2>;
}

export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="font-title text-[34px] leading-[44px] md:text-[44px] md:leading-[56px]">
      {children}
    </h1>
  );
}
