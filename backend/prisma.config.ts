import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // env()와 달리 값이 없어도 오류가 나지 않아, .env를 만들기 전에도 npm install이 됩니다.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
