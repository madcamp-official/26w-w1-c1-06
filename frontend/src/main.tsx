import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "@fontsource-variable/noto-sans-kr";
import "@fontsource/nanum-myeongjo/800.css";
import "./index.css";
import { router } from "./router";

// 앱이 시작되는 곳입니다. index.html의 <div id="root"> 안에 화면을 그립니다.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
