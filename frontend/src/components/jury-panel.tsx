import { RandomCaseLink } from "@/components/random-case-link";
import { useState } from "react";
import { useLocation } from "react-router";
import { getStatusText, isClosing, isWaiting } from "@/lib/trial";
import type { CaseDetail, Choice } from "@/lib/types";
import { Button } from "./button";
import { JuryBar, LockedJuryBar } from "./jury-bar";
import { NoticeCard } from "./notice-card";
import { Stamp } from "./stamp";
import { VoteForm, VotePreview } from "./vote-form";

// 상세 화면 오른쪽의 배심원석입니다. 상황에 맞는 카드 하나를 골라 보여 줍니다.
export function JuryPanel({
  concern,
  now,
}: {
  concern: CaseDetail;
  now: number;
}) {
  const { pathname } = useLocation();
  const [isVoting, setIsVoting] = useState(false);
  const { status, voteCount, viewer } = concern;

  // 1. 끝난 재판
  if (status === "DEFERRED" && voteCount === 0) {
    return (
      <NoticeCard
        title="배심원이 오지 않았어요"
        description="12시간 더 기다렸지만 참여한 배심원이 없어 판결하지 못했어요."
      >
        <SuspendedStamp />
      </NoticeCard>
    );
  }
  if (status === "DEFERRED") {
    return (
      <div className="flex flex-col gap-6">
        <NoticeCard
          title="끝까지 의견이 팽팽했어요"
          description="72시간이 지나도 공동 1위라 판결하지 못했어요."
        >
          <SuspendedStamp />
        </NoticeCard>
        <ResultCard concern={concern} now={now} />
      </div>
    );
  }
  // 글쓴이는 투표하지 않아도 봅니다. 아직 배심원이 없어 연장된 재판은 3번에서 알려 줍니다.
  if (viewer.canSeeResult && !isWaiting(concern)) {
    return <ResultCard concern={concern} now={now} />;
  }

  // 2. 마감 직후. 결과가 나오면 화면이 저절로 바뀝니다.
  if (isClosing(concern, now)) {
    return (
      <PanelCard concern={concern} now={now}>
        <p className="leading-[27px] text-ink-soft">
          투표 시간이 지났어요. 판결 또는 연장 여부를 확인하고 있어요.
        </p>
      </PanelCard>
    );
  }

  // 3. 아직 한 표도 없어서 연장된 재판
  if (isWaiting(concern) && !isVoting) {
    const reason = "첫 24시간 동안 투표가 없어서 12시간 더 열어 뒀어요.";
    return (
      <NoticeCard
        chip={getStatusText(concern, now)}
        title="아직 배심원이 없어요"
        description={
          viewer.isAuthor ? `${reason} 내 고민에는 투표할 수 없어요.` : `${reason} 첫 배심원이 되어 주세요.`
        }
      >
        {!viewer.isAuthor && (
          <Button onClick={() => setIsVoting(true)}>투표하러 가기</Button>
        )}
      </NoticeCard>
    );
  }

  // 4. 투표하기 (로그인 전에는 흐린 모습만)
  return (
    <PanelCard concern={concern} now={now}>
      {viewer.canVote ? (
        <VoteForm concern={concern} />
      ) : (
        <VotePreview concern={concern} loginPath={`/login?next=${pathname}`} />
      )}
      {voteCount > 0 && (
        <>
          <hr className="my-1 border-t-2 border-dashed border-ink" />
          <LockedJuryBar />
        </>
      )}
    </PanelCard>
  );
}

function ResultCard({ concern, now }: { concern: CaseDetail; now: number }) {
  const { myChoice, isAuthor } = concern.viewer;
  const isMyOpenCase = isAuthor && concern.status === "OPEN";

  return (
    <PanelCard concern={concern} now={now}>
      <h2 className="font-title text-2xl leading-8">
        {isMyOpenCase ? "내 고민에는 투표할 수 없어요" : "배심원의 선택"}
      </h2>
      {isMyOpenCase && (
        <p className="leading-[27px] text-ink-soft">
          {concern.voteCount > 0
            ? "지금까지 배심원들은 이렇게 골랐어요."
            : "아직 투표한 배심원이 없어요. 조금만 기다려 주세요."}
        </p>
      )}
      {concern.votes && concern.voteCount > 0 && (
        <JuryBar votes={concern.votes} />
      )}
      {myChoice && (
        <>
          <div className="self-center py-3"><Stamp>투표완료</Stamp></div>
          <MyVote choice={myChoice} />
          <RandomCaseLink currentId={concern.id} />
        </>
      )}
    </PanelCard>
  );
}

const myVoteStyles = {
  A: { box: "bg-side-a-soft", text: "A에" },
  B: { box: "bg-side-b-soft", text: "B에" },
  NEITHER: { box: "bg-neither-soft", text: "둘 다 아니다에" },
};

function MyVote({ choice }: { choice: Choice }) {
  const style = myVoteStyles[choice];

  return (
    <div className={`rounded-[10px] border-2 border-ink px-4 py-3.5 ${style.box}`}>
      <p className="leading-[27px] font-bold">{style.text} 투표했어요</p>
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
  concern: CaseDetail;
  now: number;
  children: React.ReactNode;
}) {
  const isOpen = concern.status === "OPEN";

  return (
    <section className="flex flex-col gap-3 rounded-[14px] border-3 border-ink bg-white px-4 py-5 sm:px-[22px] sm:py-6 shadow-card">
      <div className="flex flex-wrap justify-between gap-2 text-[15px] leading-6 font-bold">
        <span>{concern.voteCount}명 참여</span>
        <span className="text-ink-soft">
          {isOpen ? getStatusText(concern, now) : "마감"}
        </span>
      </div>
      {isOpen && concern.extended && concern.voteCount > 0 && !isClosing(concern, now) && (
        <p className="text-sm leading-6 text-ink-soft">
          연장 시간이 끝나면 다시 집계해요. 동점이면 공개 후 최대 72시간까지 연장돼요.
        </p>
      )}
      {children}
    </section>
  );
}

function SuspendedStamp() {
  return (
    <div className="flex justify-center py-6">
      <Stamp>판결불가</Stamp>
    </div>
  );
}
