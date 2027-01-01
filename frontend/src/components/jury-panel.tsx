"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Concern } from "@/lib/concerns";
import { formatTimeLeft } from "@/lib/time";
import { countVotes, getStatus } from "@/lib/trial";
import { Button } from "./button";
import { JuryBar, LockedJuryBar } from "./jury-bar";
import { NoticeCard } from "./notice-card";
import { Stamp } from "./stamp";
import { VoteForm, VotePreview } from "./vote-form";

// 상세 화면 오른쪽의 배심원석입니다. 상황에 맞는 카드 하나를 골라 보여 줍니다.
export function JuryPanel({
  concern,
  now,
  isLoggedIn,
}: {
  concern: Concern;
  now: number;
  isLoggedIn: boolean;
}) {
  const pathname = usePathname();
  const [isVoting, setIsVoting] = useState(false);

  const status = getStatus(concern, now);
  const voteCount = countVotes(concern);

  // 1. 끝난 재판
  if (status === "noVotes") {
    return (
      <NoticeCard
        title="배심원이 오지 않았어요"
        description="24시간을 더 기다렸지만 투표가 없어 판결을 유예했어요."
      >
        <SuspendedStamp />
      </NoticeCard>
    );
  }
  if (status === "tie") {
    return (
      <div className="flex flex-col gap-[18px]">
        <NoticeCard
          title="표가 똑같이 갈렸어요"
          description="가장 많은 표를 받은 선택이 둘 이상이라 판결을 유예했어요."
        >
          <SuspendedStamp />
        </NoticeCard>
        <ResultCard concern={concern} now={now} />
      </div>
    );
  }
  if (status === "decided" || concern.myVote) {
    return <ResultCard concern={concern} now={now} />;
  }

  // 2. 아직 한 표도 없어서 연장된 재판
  if (concern.extended && voteCount === 0 && !isVoting) {
    const reason = "첫 24시간 동안 투표가 없어서 24시간 더 열어 뒀어요.";
    return (
      <NoticeCard
        chip="24시간 연장"
        title="아직 배심원이 없어요"
        description={
          concern.isMine ? reason : `${reason} 첫 배심원이 되어 주세요.`
        }
      >
        {!concern.isMine && (
          <Button onClick={() => setIsVoting(true)}>투표하러 가기</Button>
        )}
      </NoticeCard>
    );
  }

  // 3. 내가 쓴 고민
  if (concern.isMine) {
    return (
      <NoticeCard
        chip="내가 쓴 고민"
        title="내 고민에는 투표할 수 없어요"
        description={`배심원의 판단을 기다려 주세요. 지금까지 ${voteCount}명이 참여했어요.`}
      />
    );
  }

  // 4. 투표하기 (로그인 전에는 흐린 모습만)
  return (
    <PanelCard concern={concern} now={now}>
      {isLoggedIn ? (
        <VoteForm concern={concern} />
      ) : (
        <VotePreview concern={concern} loginHref={`/login?next=${pathname}`} />
      )}
      {voteCount > 0 && (
        <>
          <hr className="my-1 border-line" />
          <LockedJuryBar />
        </>
      )}
    </PanelCard>
  );
}

function ResultCard({ concern, now }: { concern: Concern; now: number }) {
  return (
    <PanelCard concern={concern} now={now}>
      <h2 className="text-[19px] leading-7 font-bold">배심원의 선택</h2>
      <JuryBar votes={concern.votes} />
      {concern.myVote && <MyVote side={concern.myVote} />}
    </PanelCard>
  );
}

const myVoteStyles = {
  A: { box: "bg-side-a-soft", title: "text-side-a-text", text: "A에" },
  B: { box: "bg-side-b-soft", title: "text-side-b-text", text: "B에" },
  NEITHER: { box: "bg-neither-soft", title: "", text: "둘 다 아니다에" },
};

function MyVote({ side }: { side: keyof typeof myVoteStyles }) {
  const style = myVoteStyles[side];

  return (
    <div className={`rounded-[13px] px-4 py-3.5 ${style.box}`}>
      <p className={`leading-[27px] font-bold ${style.title}`}>
        {style.text} 투표했어요
      </p>
      <p className="text-sm leading-[22px]">투표는 바꿀 수 없어요.</p>
    </div>
  );
}

// 참여 인원과 남은 시간이 위에 있는 카드
function PanelCard({
  concern,
  now,
  children,
}: {
  concern: Concern;
  now: number;
  children: React.ReactNode;
}) {
  const isOpen = getStatus(concern, now) === "open";

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-line bg-white px-[22px] py-6 shadow-card">
      <div className="flex justify-between text-[15px] leading-6 font-bold">
        <span>{countVotes(concern)}명 참여</span>
        <span className={isOpen ? "text-stamp" : "text-ink-soft"}>
          {formatTimeLeft(concern.endsAt, now)}
        </span>
      </div>
      {children}
    </section>
  );
}

function SuspendedStamp() {
  return (
    <div className="flex justify-center py-6">
      <Stamp>판결유예</Stamp>
    </div>
  );
}
