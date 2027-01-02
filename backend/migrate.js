// drizzle 폴더의 SQL 중 아직 적용하지 않은 것만 DB에 적용합니다.
// 배포 이미지에는 drizzle-kit이 없어서 api 컨테이너가 켜질 때 이 파일을 먼저 실행합니다.
// 개발할 때는 지금처럼 npm run db:migrate를 씁니다.
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  console.log('DB 마이그레이션 완료');
} finally {
  await pool.end();
}
