import { connection } from "next/server";
import { apiGet } from "@/lib/api";

type Health = { server: string; database: string };

// 연결 확인용 화면 (주소: /health)
// 프론트 → 백엔드 → DB가 모두 이어지는지 볼 때 씁니다. 나중에 지워도 됩니다.
export default async function HealthPage() {
  await connection(); // 빌드할 때가 아니라 접속할 때마다 실행합니다.

  const health = await apiGet<Health>("/health").catch(() => null);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold">연결 확인</h1>
      {health ? (
        <p className="mt-4 text-side-a">백엔드와 DB에 연결됐어요.</p>
      ) : (
        <p className="mt-4 text-stamp">
          연결하지 못했어요. 백엔드와 DB가 켜져 있는지 확인해 주세요.
        </p>
      )}
    </main>
  );
}
