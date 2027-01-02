import { sql } from 'drizzle-orm';

// 한국 시간으로 오늘 날짜. 오늘의 고민은 이 날짜(featured_on)로 찾습니다.
export const koreanToday = sql`(now() AT TIME ZONE 'Asia/Seoul')::date`;
