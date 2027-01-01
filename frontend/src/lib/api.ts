const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

// 백엔드에 GET 요청을 보내고 JSON을 돌려줍니다.
// 사용 예: const health = await apiGet<Health>("/api/health");
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`GET ${path} 실패 (${response.status})`);
  }
  return response.json();
}
