import { maxLengths } from "@/lib/types";
import { Button, ButtonLink } from "../button";
import { Field } from "../field";
import { NoticeCard } from "../notice-card";

// 고민이 바로 접수되지 않는 경우입니다. 문구는 docs/feature-spec.md의 F-02를 따릅니다.

export function AskAgain({
  answer,
  onChange,
  onSubmit,
  isChecking,
  error,
}: {
  answer: string;
  onChange: (answer: string) => void;
  onSubmit: () => void;
  isChecking: boolean;
  error: string;
}) {
  return (
    <Centered>
      <NoticeCard
        chip="되묻기 (한 번만)"
        title="하나만 더 알려 주세요"
        description="두 입장으로 나누기에 정보가 조금 부족해요. 어떤 두 선택 사이에서 고민하고 있나요?"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!isChecking) onSubmit();
          }}
        >
          <fieldset
            disabled={isChecking}
            className="flex min-w-0 flex-col gap-3.5"
          >
            <Field
              label="답"
              hideLabel
              rows={3}
              value={answer}
              onChange={onChange}
              placeholder="여기에 답해 주세요"
              maxLength={maxLengths.answer}
              error={error}
            />
            <Button type="submit" disabled={isChecking || answer.trim() === ""}>
              {isChecking ? "확인하는 중" : "답 보내기"}
            </Button>
            {isChecking && (
              <p role="status" className="leading-[27px] text-ink-soft">
                답을 읽고 다시 살펴보고 있어요.
              </p>
            )}
          </fieldset>
        </form>
      </NoticeCard>
    </Centered>
  );
}

export type StopReason =
  | "PROHIBITED"
  | "PERSONAL_INFO"
  | "CANNOT_SPLIT"
  | "CANNOT_SPLIT_AFTER_ANSWER" // 되물은 뒤에도 못 나눔
  | "CRISIS";

const stopMessages: Record<
  StopReason,
  { chip: string; title: string; description: string; canRewrite: boolean }
> = {
  PROHIBITED: {
    chip: "접수 불가",
    title: "이 고민은 접수할 수 없어요",
    description:
      "법적·윤리적으로 문제가 될 수 있는 내용이 있어 재판을 열지 않아요.",
    canRewrite: false,
  },
  PERSONAL_INFO: {
    chip: "반려",
    title: "신상 정보가 들어 있어요",
    description: "누구인지 알 수 있는 정보를 빼고 다시 써 주세요.",
    canRewrite: true,
  },
  CANNOT_SPLIT: {
    chip: "반려",
    title: "두 입장으로 나누지 못했어요",
    description:
      "A와 B가 서로 다른 선택으로 나뉘지 않아요. 두 선택이 드러나게 다시 써 주세요.",
    canRewrite: true,
  },
  CANNOT_SPLIT_AFTER_ANSWER: {
    chip: "반려",
    title: "두 입장으로 나누지 못했어요",
    description:
      "한 번 더 여쭤봤지만 A와 B로 나누기 어려운 고민이에요. 서로 다른 두 선택이 드러나게 다시 써 주세요.",
    canRewrite: true,
  },
  CRISIS: {
    chip: "도움 안내",
    title: "지금 많이 힘드신가요?",
    description:
      "이 이야기는 재판보다 직접 들어 줄 사람이 필요해 보여요. 자살예방상담전화 109에서 24시간 이야기할 수 있어요. 급한 상황이면 112나 119로 연락해 주세요.",
    canRewrite: false,
  },
};

// 재판을 열 수 없는 이유를 알려 줍니다.
export function Stopped({
  reason,
  onRewrite,
  onLeave,
}: {
  reason: StopReason;
  onRewrite: () => void;
  onLeave: () => void;
}) {
  const { chip, title, description, canRewrite } = stopMessages[reason];

  return (
    <Centered>
      <NoticeCard chip={chip} title={title} description={description}>
        {canRewrite ? (
          <Button onClick={onRewrite}>다시 쓰기</Button>
        ) : (
          <ButtonLink to="/" variant="light" onClick={onLeave}>
            홈으로 가기
          </ButtonLink>
        )}
      </NoticeCard>
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[440px]">{children}</div>;
}
