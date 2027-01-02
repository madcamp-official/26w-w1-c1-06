import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useBlocker, useNavigate } from "react-router";
import { Button, ButtonLink } from "@/components/button";
import { NoticeCard } from "@/components/notice-card";
import { LoginBox } from "@/components/login-box";
import { ConcernForm } from "@/components/new-concern/concern-form";
import { ConfirmOptions } from "@/components/new-concern/confirm-options";
import {
  AskAgain,
  Stopped,
  type StopReason,
} from "@/components/new-concern/results";
import { PageMain } from "@/components/page-main";
import { PageStatus } from "@/components/page-status";
import { answerDraft, ApiError, publishDraft, submitDraft } from "@/lib/api";
import {
  clearDraft,
  emptyDraft,
  isEmptyDraft,
  loadDraft,
  saveDraft,
  type CheckedOptions,
  type Question,
} from "@/lib/draft";
import { userKey } from "@/lib/query-client";
import { showToast } from "@/lib/toast";
import { maxLengths, type DraftInput, type ReviewResult } from "@/lib/types";
import { useUser } from "@/lib/use-user";

// 접수는 한 주소 안에서 단계만 바뀝니다. 그래서 "이전"을 눌러도 쓴 내용이 남아 있습니다.
type Step =
  | { name: "form" }
  | ({ name: "ask" } & Question)
  | ({ name: "confirm" } & CheckedOptions)
  | { name: "stopped"; reason: StopReason };

// 고민 접수 화면 (주소: /concerns/new)
export function NewConcernPage() {
  const user = useUser();
  if (!user.data) return <PageStatus queries={[user]} />;
  if (!user.data.user) return <LoginBox next="/concerns/new" />;
  return <DraftEditor key={user.data.user.id} userId={user.data.user.id} />;
}

function DraftEditor({ userId }: { userId: number }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [publishUncertain, setPublishUncertain] = useState(false);
  const [saved] = useState(() => loadDraft(userId));
  const [draft, setDraft] = useState(saved.draft);
  const [step, setStep] = useState<Step>(() => {
    if (saved.options) return { name: "confirm", ...saved.options };
    if (saved.question) return { name: "ask", ...saved.question };
    return { name: "form" };
  });
  const [isRestored, setIsRestored] = useState(!isEmptyDraft(saved.draft));
  const [isExpired, setIsExpired] = useState(false);

  // 내용이 바뀔 때마다 저장합니다. 되묻기와 선택지 확인은 새로고침해도 그 단계에서 이어집니다.
  useEffect(() => {
    const options =
      step.name === "confirm"
        ? { draftId: step.draftId, a: step.a, b: step.b }
        : null;
    const question =
      step.name === "ask"
        ? { draftId: step.draftId, answer: step.answer }
        : null;
    saveDraft(userId, { draft, options, question });
  }, [userId, draft, step]);

  const submit = useMutation({
    mutationFn: submitDraft,
    onMutate: () => setIsExpired(false),
    onSuccess: (review) => showReview(review),
  });
  const answer = useMutation({
    mutationFn: ({ draftId, answer }: Question) => answerDraft(draftId, answer),
    onSuccess: (review) => showReview(review, true),
    onError: (error, { answer }) => {
      if (!isDraftGone(error)) return;
      // 서버에 물어본 고민이 없습니다. 쓴 답을 잃지 않게 고민 내용 뒤에 붙입니다.
      const body = `${draft.body.trim()}\n${answer}`;
      if (body.length <= maxLengths.body) setDraft({ ...draft, body });
      startOver();
    },
  });
  const published = useRef(false);
  const publish = useMutation({
    mutationFn: ({ draftId, a, b }: CheckedOptions) =>
      publishDraft(draftId, { optionA: a.text, optionB: b.text }),
    onSuccess: (result) => {
      if ("caseId" in result) {
        published.current = true;
        clearDraft(userId);
        return queryClient.invalidateQueries({ queryKey: ["cases"] });
      }
    },
  });

  const busy = submit.isPending || answer.isPending || publish.isPending;
  const blocker = useBlocker(() => busy && !published.current);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    showToast("처리가 끝나면 이동할 수 있어요.");
  }, [blocker]);

  useEffect(() => {
    if (!busy) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      // 세션 만료 시 캐시를 비운 뒤 로그인 화면으로 이동합니다.
      if (!queryClient.getQueryData(userKey) || published.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [busy, queryClient]);

  function goTo(next: Step) {
    setStep(next);
    setIsRestored(false);
    window.scrollTo(0, 0);
  }

  function handleSubmit() {
    if (!draft.category) return;
    const input: DraftInput = {
      category: draft.category,
      title: draft.title.trim(),
      body: draft.body.trim(),
      optionA: draft.optionA.trim() || null,
      optionB: draft.optionB.trim() || null,
    };
    answer.reset();
    publish.reset();
    submit.mutate(input);
  }

  // AI 검사 결과에 맞는 단계로 갑니다.
  function showReview(review: ReviewResult, isAfterAnswer = false) {
    if (review.outcome === "NEED_MORE") {
      goTo({ name: "ask", draftId: review.draftId, answer: "" });
    } else if (review.outcome === "CRISIS") {
      goTo({ name: "stopped", reason: "CRISIS" });
    } else if (review.outcome === "REJECTED") {
      const isUnsplit = review.reason === "CANNOT_SPLIT" && isAfterAnswer;
      goTo({
        name: "stopped",
        reason: isUnsplit ? "CANNOT_SPLIT_AFTER_ANSWER" : review.reason,
      });
    } else {
      const checked = review.draft;
      // 되묻기에 답하면 서버가 고민 내용 뒤에 답을 붙입니다.
      if (checked.body.length <= maxLengths.body) {
        setDraft((current) => ({ ...current, body: checked.body }));
      }
      goTo({
        name: "confirm",
        draftId: checked.id,
        a: { text: checked.optionA, isFromAi: checked.optionAByAi },
        b: { text: checked.optionB, isFromAi: checked.optionBByAi },
      });
    }
  }

  // 양식으로 돌아갑니다. 선택지는 직접 쓴 것만 남깁니다.
  function goBack({ a, b }: CheckedOptions) {
    setDraft({
      ...draft,
      optionA: a.isFromAi ? "" : a.text,
      optionB: b.isFromAi ? "" : b.text,
    });
    goTo({ name: "form" });
  }

  // 서버에 작성 중이던 고민이 없으면 쓴 내용을 가지고 양식부터 다시 합니다.
  function startOver(options?: CheckedOptions) {
    if (options) goBack(options);
    else goTo({ name: "form" });
    submit.reset();
    setIsExpired(true);
  }

  function handlePublish(options: CheckedOptions) {
    publish.mutate(options, {
      onSuccess: (result) => {
        if ("caseId" in result) {
          void navigate(`/concerns/${result.caseId}`);
          showToast("재판이 열렸어요. 24시간 동안 투표를 받아요.");
          return;
        }
        // 고친 선택지가 통과하지 못했습니다. "다시 쓰기"를 위해 쓴 선택지를 남깁니다.
        goBack(options);
        showReview(result);
      },
      onError: (error) => {
        if (isDraftGone(error)) {
          setPublishUncertain(true);
        }
      },
    });
  }

  if (publishUncertain) {
    return (
      <PageMain>
        <NoticeCard title="공개 여부를 확인할 수 없어요" description="이미 공개됐거나 다른 창에서 초안이 바뀌었을 수 있어요.">
          <ButtonLink to="/">홈으로 가기</ButtonLink>
          <Button
            variant="light"
            onClick={() => {
              setPublishUncertain(false);
              if (step.name === "confirm") startOver(step);
            }}
          >
            작성 내용으로 돌아가기
          </Button>
        </NoticeCard>
      </PageMain>
    );
  }

  return (
    <PageMain>
      {step.name === "form" && (
        <ConcernForm
          draft={draft}
          onChange={setDraft}
          onSubmit={handleSubmit}
          onClear={() => {
            setDraft(emptyDraft);
            setIsRestored(false);
          }}
          isRestored={isRestored}
          isChecking={submit.isPending}
          error={
            isExpired
              ? "시간이 지나 검사를 다시 해야 해요. 고민 접수하기를 한 번 더 눌러 주세요."
              : (submit.error?.message ?? "")
          }
        />
      )}
      {step.name === "ask" && (
        <AskAgain
          answer={step.answer}
          onChange={(text) => setStep({ ...step, answer: text })}
          onSubmit={() =>
            answer.mutate({ draftId: step.draftId, answer: step.answer.trim() })
          }
          isChecking={answer.isPending}
          error={answer.error?.message ?? ""}
        />
      )}
      {step.name === "confirm" && draft.category && (
        <ConfirmOptions
          category={draft.category}
          title={draft.title}
          a={step.a}
          b={step.b}
          onChange={(a, b) => setStep({ ...step, a, b })}
          onBack={() => goBack(step)}
          onOpen={() => handlePublish(step)}
          isOpening={publish.isPending}
          error={publish.error?.message ?? ""}
        />
      )}
      {step.name === "stopped" && (
        <Stopped
          reason={step.reason}
          onRewrite={() => goTo({ name: "form" })}
          onLeave={() => clearDraft(userId)}
        />
      )}
    </PageMain>
  );
}

// 이미 공개했거나 다른 고민으로 바뀐 경우입니다.
function isDraftGone(error: Error): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "NOT_FOUND" || error.code === "DRAFT_STATUS")
  );
}
