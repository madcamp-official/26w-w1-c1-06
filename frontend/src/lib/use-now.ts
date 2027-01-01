import { useEffect, useState } from "react";

// 현재 시각입니다. 남은 시간이 줄어들도록 30초마다 다시 맞춥니다.
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return now;
}
