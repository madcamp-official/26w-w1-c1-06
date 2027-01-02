import { useEffect, useState } from "react";

// 현재 시각입니다. 남은 시간이 줄어들도록 30초마다, 그리고 화면에 있는 고민이 마감되는 순간 다시 맞춥니다.
export function useNow(trials: { closesAt: string }[] = []): number {
  const [now, setNow] = useState(() => Date.now());
  const nextClose = Math.min(
    ...trials
      .map((trial) => Date.parse(trial.closesAt))
      .filter((closesAt) => closesAt > now),
  );

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 30_000);
    // 다른 탭에 있다가 돌아오면 바로 맞춥니다.
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!Number.isFinite(nextClose)) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.max(0, nextClose - Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [nextClose]);

  return now;
}
