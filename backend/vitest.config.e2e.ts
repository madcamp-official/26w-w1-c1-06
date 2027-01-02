import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // 모두 같은 DB를 쓰므로 서로 영향을 주지 않게 한 파일씩 실행합니다.
    fileParallelism: false,
  },
});
