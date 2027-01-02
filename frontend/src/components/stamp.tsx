// 판결 도장 (판결완료, 판결유예)
export function Stamp({ children }: { children: string }) {
  return (
    <span className="inline-block shrink-0 -rotate-8 rounded-md border-4 border-stamp bg-white px-[17px] py-2.5 font-stamp text-[28px] leading-[34px] font-extrabold whitespace-nowrap text-stamp">
      {children}
    </span>
  );
}

// 고민 목록 카드에 찍는 작은 도장 (투표 완료, 판결 유예)
export function SmallStamp({ children }: { children: string }) {
  return (
    <span className="inline-block shrink-0 -rotate-4 rounded-[5px] border-2 border-stamp bg-white px-2 py-px text-sm leading-[22px] font-bold whitespace-nowrap text-stamp">
      {children}
    </span>
  );
}
