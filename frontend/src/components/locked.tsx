// 아직 볼 수 없는 내용을 흐리게 깔고, 그 위에 안내를 얹습니다.
// 흐림은 개발자 도구로 지울 수 있으니 preview에는 진짜 데이터를 넣지 마세요.
export function Locked({
  preview,
  children,
}: {
  preview: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      {/* inert: 마우스, 키보드, 화면 낭독기가 모두 건너뜁니다. */}
      <div inert aria-hidden className="opacity-60 blur-[5px] select-none">
        {preview}
      </div>
      <div className="absolute inset-0 flex items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
