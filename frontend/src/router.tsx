import { createBrowserRouter } from "react-router";
import { Layout } from "@/components/layout";
import { ConcernListPage } from "@/pages/concern-list-page";
import { ConcernPage } from "@/pages/concern-page";
import { HealthPage } from "@/pages/health-page";
import { HomePage } from "@/pages/home-page";
import { LoginPage } from "@/pages/login-page";
import { MyPage } from "@/pages/my-page";
import { NewConcernPage } from "@/pages/new-concern-page";
import { NotFoundPage } from "@/pages/not-found-page";

// 주소와 화면을 잇는 표입니다. 화면을 새로 만들면 여기에 한 줄 추가합니다.
export const router = createBrowserRouter([
  {
    Component: Layout,
    children: [
      { path: "/", Component: HomePage },
      { path: "/concerns", Component: ConcernListPage },
      { path: "/concerns/new", Component: NewConcernPage },
      { path: "/concerns/:id", Component: ConcernPage },
      { path: "/my", Component: MyPage },
      { path: "/login", Component: LoginPage },
      { path: "/health", Component: HealthPage },
      { path: "*", Component: NotFoundPage },
    ],
  },
]);
