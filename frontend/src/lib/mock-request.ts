// 서버에 요청을 보내고 기다리는 것을 흉내 냅니다. API가 생기면 지웁니다.
// 주소 끝에 아래를 붙이면 다른 상황을 볼 수 있습니다. 예: /concerns?mock=fail
//   ?mock=slow  응답이 3초 걸립니다.
//   ?mock=fail  요청마다 처음 한 번은 실패하고, 다시 시도하면 성공합니다.
const failedOnce = new Set<string>();

export async function mockRequest(name: string): Promise<void> {
  const mode = new URLSearchParams(window.location.search).get("mock");
  await new Promise((resolve) =>
    setTimeout(resolve, mode === "slow" ? 3000 : 300),
  );
  if (mode === "fail" && !failedOnce.has(name)) {
    failedOnce.add(name);
    throw new Error(`${name} 요청 실패 (연습용)`);
  }
}
