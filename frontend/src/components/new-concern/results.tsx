import { useState } from "react";
import { Button, ButtonLink } from "../button";
import { Field } from "../field";
import { NoticeCard } from "../notice-card";

// 고민이 바로 접수되지 않는 세 가지 경우입니다.

export function AskAgain({
  question,
  onAnswer,
  isChecking,
  error,
}: {
  question: string;
  onAnswer: (answer: string) => void;
  isChecking: boolean;
  error: string;
}) {
  const [answer, setAnswer] = useState("");

  return (
    <Centered>
      <NoticeCard
        chip="되묻기 (한 번만)"
        title="하나만 더 알려 주세요"
        description={question}
      >
        <form
          className="flex flex-col gap-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            onAnswer(answer.trim());
          }}
        >
          <Field
            label="답"
            hideLabel
            rows={3}
            value={answer}
            onChange={setAnswer}
            placeholder="여기에 답해 주세요"
            maxLength={500}
            error={error}
          />
          <Button type="submit" disabled={isChecking || answer.trim() === ""}>
            {isChecking ? "확인하는 중" : "답 보내기"}
          </Button>
        </form>
      </NoticeCard>
    </Centered>
  );
}

export function Rejected({ onRewrite }: { onRewrite: () => void }) {
  return (
    <Centered>
      <NoticeCard
        chip="반려"
        title="두 입장으로 나누지 못했어요"
        description="한 번 더 여쭤봤지만 A와 B로 나누기 어려운 고민이에요. 서로 다른 두 선택이 드러나게 다시 써 주세요."
      >
        <Button onClick={onRewrite}>다시 쓰기</Button>
      </NoticeCard>
    </Centered>
  );
}

export function Blocked() {
  return (
    <Centered>
      <NoticeCard
        chip="접수 불가"
        title="이 고민은 접수할 수 없어요"
        description="법적·윤리적으로 문제가 될 수 있는 내용이 있어 재판을 열지 않아요."
      >
        <ButtonLink to="/" variant="light">
          홈으로 가기
        </ButtonLink>
      </NoticeCard>
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[440px]">{children}</div>;
}
