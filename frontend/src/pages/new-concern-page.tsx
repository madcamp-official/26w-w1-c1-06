import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ConcernForm } from "@/components/new-concern/concern-form";
import { ConfirmOptions } from "@/components/new-concern/confirm-options";
import { AskAgain, Blocked, Rejected } from "@/components/new-concern/results";
import { LoginBox } from "@/components/login-box";
import { PageMain } from "@/components/page-main";
import { PageStatus } from "@/components/page-status";
import {
  clearDraft,
  emptyDraft,
  isEmptyDraft,
  loadDraft,
  saveDraft,
  type DraftOption,
} from "@/lib/draft";
import { reviewConcern, type Review } from "@/lib/mock-ai";
import { createConcern, useStore } from "@/lib/store";

// 접수는 한 주소 안에서 단계만 바뀝니다. 그래서 "이전"을 눌러도 쓴 내용이 남아 있습니다.
type Step =
  | { name: "form" }
  | { name: "ask"; question: string }
  | { name: "confirm"; a: DraftOption; b: DraftOption }
  | { name: "rejected" }
  | { name: "blocked" };

type Options = { a: DraftOption; b: DraftOption };

// 고민 접수 화면 (주소: /concerns/new)
export function NewConcernPage() {
  const navigate = useNavigate();
  const store = useStore();
  const [saved] = useState(loadDraft);
  const [draft, setDraft] = useState(saved.draft);
  const [step, setStep] = useState<Step>(
    saved.options ? { name: "confirm", ...saved.options } : { name: "form" },
  );
  const [isRestored, setIsRestored] = useState(!isEmptyDraft(saved.draft));
  const [isChecking, setIsChecking] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState("");

  // 내용이 바뀔 때마다 저장합니다. 선택지 확인 단계가 아니면 양식부터 다시 시작합니다.
  useEffect(() => {
    const options = step.name === "confirm" ? { a: step.a, b: step.b } : null;
    saveDraft({ draft, options });
  }, [draft, step]);

  if (store.status !== "ready") return <PageStatus status={store.status} />;
  if (!store.isLoggedIn) return <LoginBox next="/concerns/new" />;

  function goTo(next: Step) {
    setStep(next);
    setError("");
    setIsRestored(false);
    window.scrollTo(0, 0);
  }

  async function review(answer?: string) {
    const trimmed = {
      ...draft,
      title: draft.title.trim(),
      body: draft.body.trim(),
      optionA: draft.optionA.trim(),
      optionB: draft.optionB.trim(),
    };
    setDraft(trimmed);
    setIsChecking(true);
    setError("");
    let review: Review;
    try {
      review = await reviewConcern({ ...trimmed, answer });
    } catch {
      setError("고민을 확인하지 못했어요. 다시 시도해 주세요.");
      return;
    } finally {
      setIsChecking(false);
    }

    if (review.result === "ready") {
      goTo({
        name: "confirm",
        a: { text: review.optionA, isFromAi: trimmed.optionA === "" },
        b: { text: review.optionB, isFromAi: trimmed.optionB === "" },
      });
    } else if (review.result === "ask") {
      goTo({ name: "ask", question: review.question });
    } else {
      goTo({ name: review.result });
    }
  }

  function goBack({ a, b }: Options) {
    // 직접 쓴 선택지만 양식에 남깁니다.
    setDraft({
      ...draft,
      optionA: a.isFromAi ? "" : a.text,
      optionB: b.isFromAi ? "" : b.text,
    });
    goTo({ name: "form" });
  }

  async function openTrial({ a, b }: Options) {
    if (!draft.category) return;
    setIsOpening(true);
    setError("");
    try {
      const id = await createConcern({
        category: draft.category,
        title: draft.title,
        body: draft.body,
        optionA: a.text,
        optionB: b.text,
      });
      clearDraft();
      navigate(`/concerns/${id}`);
    } catch {
      setError("재판을 열지 못했어요. 다시 시도해 주세요.");
      setIsOpening(false);
    }
  }

  return (
    <PageMain>
      {step.name === "form" && (
        <ConcernForm
          draft={draft}
          onChange={setDraft}
          onSubmit={() => review()}
          onClear={() => {
            setDraft(emptyDraft);
            setIsRestored(false);
          }}
          isRestored={isRestored}
          isChecking={isChecking}
          error={error}
        />
      )}
      {step.name === "confirm" && draft.category && (
        <ConfirmOptions
          category={draft.category}
          title={draft.title}
          a={step.a}
          b={step.b}
          onChange={(a, b) => setStep({ name: "confirm", a, b })}
          onBack={() => goBack(step)}
          onOpen={() => openTrial(step)}
          isOpening={isOpening}
          error={error}
        />
      )}
      {step.name === "ask" && (
        <AskAgain
          question={step.question}
          onAnswer={review}
          isChecking={isChecking}
          error={error}
        />
      )}
      {step.name === "rejected" && (
        <Rejected onRewrite={() => goTo({ name: "form" })} />
      )}
      {step.name === "blocked" && <Blocked />}
    </PageMain>
  );
}
