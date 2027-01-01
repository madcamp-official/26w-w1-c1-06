import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // tsconfig.app.json에 적은 "@/" 경로를 그대로 씁니다.
  resolve: { tsconfigPaths: true },
  // 백엔드가 http://localhost:3000 에서 온 요청만 받으므로 포트를 고정합니다.
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
});
