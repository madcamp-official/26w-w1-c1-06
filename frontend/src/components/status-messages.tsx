import { useEffect, useState } from "react";
import { useToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";

// 상단 바 아래에 인터넷이 끊긴 것을 알려 줍니다.
export function OfflineBanner() {
  const isOnline = useOnline();

  return (
    <div role="status">
      {!isOnline && (
        <p className="border-b-3 border-ink bg-surface px-6 py-2.5 text-center leading-[27px] font-bold">
          인터넷 연결이 끊겼어요. 다시 연결되면 새로 불러올게요.
        </p>
      )}
    </div>
  );
}

// 투표나 댓글처럼 방금 한 일의 결과를 화면 아래에 잠깐 보여 줍니다.
export function ToastMessage() {
  const toast = useToast();

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-6"
    >
      {toast && (
        <p
          key={toast.id}
          className={`rounded-[12px] border-3 border-ink px-5 py-3 leading-[27px] font-bold text-white ${
            toast.isError ? "bg-stamp" : "bg-ink"
          }`}
        >
          {toast.message}
        </p>
      )}
    </div>
  );
}

export function ReviewProgress({ children }: { children: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 10_000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <p role="status" className="flex items-center gap-2 leading-[27px] text-ink-soft">
      <span aria-hidden className="size-4 shrink-0 rounded-full border-2 border-ink border-t-transparent motion-safe:animate-spin" />
      {slow ? "평소보다 오래 걸리고 있어요. 이 화면에서 잠시 기다려 주세요." : children}
    </p>
  );
}
