import type { Metadata } from "next";
import { Nanum_Myeongjo, Noto_Sans_KR } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
});

// 로고와 판결 도장에만 쓰는 글꼴입니다.
const nanumMyeongjo = Nanum_Myeongjo({
  variable: "--font-nanum-myeongjo",
  weight: "800",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "익명 고민 재판소",
};

// 모든 페이지를 감싸는 공통 틀입니다. 각 page.tsx가 children 자리에 들어갑니다.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${notoSansKr.variable} ${nanumMyeongjo.variable}`}
    >
      <body className="bg-white font-sans text-ink antialiased">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
