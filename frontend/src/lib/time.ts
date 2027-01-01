// 마감 시각을 "13시간 남음" 같은 글자로 바꿉니다.
export function formatTimeLeft(endsAt: number, now: number): string {
  const minutesLeft = Math.ceil((endsAt - now) / (60 * 1000));

  if (minutesLeft <= 0) return "마감";
  if (minutesLeft < 60) return `${minutesLeft}분 남음`;
  return `${Math.floor(minutesLeft / 60)}시간 남음`;
}
