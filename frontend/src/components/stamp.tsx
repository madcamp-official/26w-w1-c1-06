// 판결 도장 (판결완료, 판결유예)
export function Stamp({ children }: { children: string }) {
  return (
    <span className="inline-block shrink-0 -rotate-8 rounded-md border-4 border-stamp bg-white px-[17px] py-2.5 font-stamp text-[28px] leading-[34px] font-extrabold whitespace-nowrap text-stamp">
      {children}
    </span>
  );
}
