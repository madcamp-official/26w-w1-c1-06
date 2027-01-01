// 본문의 너비와 여백을 모든 화면에서 똑같이 맞춥니다.
export function PageMain({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[1160px] flex-col gap-5 px-6 py-12">
      {children}
    </main>
  );
}

export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-[32px] leading-[43px] font-bold tracking-[-0.03em] md:text-[40px] md:leading-[53px]">
      {children}
    </h1>
  );
}
