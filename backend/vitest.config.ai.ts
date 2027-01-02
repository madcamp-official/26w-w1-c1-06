import { defineConfig } from 'vitest/config';

// 실제 Gemini를 부르는 시험입니다. 무료 한도를 쓰므로 프롬프트를 고쳤을 때만 실행합니다.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.ai-spec.ts'],
    testTimeout: 60_000,
  },
});
