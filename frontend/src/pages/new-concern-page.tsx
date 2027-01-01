import { useState } from "react";
import { useNavigate } from "react-router";
import {
  ConcernForm,
  type ConcernDraft,
} from "@/components/new-concern/concern-form";
import {
  ConfirmOptions,
  type DraftOption,
} from "@/components/new-concern/confirm-options";
import { AskAgain, Blocked, Rejected } from "@/components/new-concern/results";
import { LoginBox } from "@/components/login-box";
import { PageMain } from "@/components/page-main";
import { PageStatus } from "@/components/page-status";
import { reviewConcern, type Review } from "@/lib/mock-ai";
import { createConcern, useStore } from "@/lib/store";

// 접수는 한 주소 안에서 단계만 바뀝니다. 그래서 "이전"을 눌러도 쓴 내용이 남아 있습니다.
type Step =
  | { name: "form" }
  | { name: "ask"; question: string }
  | { name: "confirm"; a: DraftOption; b: DraftOption }
  | { name: "rejected" }
  | { name: "blocked" };

const emptyDraft: ConcernDraft = {
  category: null,
  title: "",
  body: "",
  optionA: "",
  optionB: "",
};

// 고민 접수 화면 (주소: /concerns/new)
export function NewConcernPage() {
  const navigate = useNavigate();
  const store = useStore();
  const [draft, setDraft] = useState(emptyDraft);
  const [step, setStep] = useState<Step>({ name: "form" });
  const [isChecking, setIsChecking] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState("");

  if (store.status !== "ready") return <PageStatus status={store.status} />;
  if (!store.isLoggedIn) return <LoginBox next="/concerns/new" />;

  function goTo(next: Step) {
    setStep(next);
    setError("");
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

  function goBack(a: DraftOption, b: DraftOption) {
    // 직접 쓴 선택지만 양식에 남깁니다.
    setDraft({
      ...draft,
      optionA: a.isFromAi ? "" : a.text,
      optionB: b.isFromAi ? "" : b.text,
    });
    goTo({ name: "form" });
  }

  async function openTrial(a: DraftOption, b: DraftOption) {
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
          isChecking={isChecking}
          error={error}
        />
      )}
      {step.name === "confirm" && draft.category && (
        <ConfirmOptions
          category={draft.category}
          title={draft.title}
          initialA={step.a}
          initialB={step.b}
          onBack={goBack}
          onOpen={openTrial}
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
