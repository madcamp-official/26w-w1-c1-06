"use client";

import { useRouter } from "next/navigation";
import { login } from "@/lib/store";
import { Button, ButtonLink } from "./button";

// next: 로그인한 뒤에 갈 주소
export function LoginBox({ next }: { next: string }) {
  const router = useRouter();

  return (
    <main className="px-6 py-16 md:py-[110px]">
      <div className="mx-auto flex max-w-[440px] flex-col gap-3.5 rounded-[20px] border border-line bg-white p-7 shadow-card">
        <h1 className="text-2xl leading-[34px] font-bold">
          로그인하고 배심원석에 앉으세요
        </h1>
        <p className="leading-[27px] text-ink-soft">
          구경은 그냥 하셔도 돼요. 투표, 댓글, 고민 접수에만 로그인이 필요해요.
        </p>
        {/* 지금은 누르면 바로 로그인된 것으로 처리합니다. */}
        <Button
          onClick={() => {
            login();
            router.push(next);
          }}
        >
          Google로 계속하기
        </Button>
        <ButtonLink href="/" variant="light">
          구경만 할게요
        </ButtonLink>
      </div>
    </main>
  );
}
