import { StrictMode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "@fontsource-variable/noto-sans-kr";
import "@fontsource/black-han-sans";
import "@fontsource/nanum-myeongjo/800.css";
import "./index.css";
import { queryClient } from "./lib/query-client";
import { router } from "./router";

// 앱이 시작되는 곳입니다. index.html의 <div id="root"> 안에 화면을 그립니다.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
