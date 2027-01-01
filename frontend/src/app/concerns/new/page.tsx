"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { reviewConcern } from "@/lib/mock-ai";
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
export default function NewConcernPage() {
  const router = useRouter();
  const store = useStore();
  const [draft, setDraft] = useState(emptyDraft);
  const [step, setStep] = useState<Step>({ name: "form" });
  const [isChecking, setIsChecking] = useState(false);

  if (!store) return null;
  if (!store.isLoggedIn) return <LoginBox next="/concerns/new" />;

  function goTo(next: Step) {
    setStep(next);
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
    const review = await reviewConcern({ ...trimmed, answer });
    setIsChecking(false);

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

  function openTrial(a: DraftOption, b: DraftOption) {
    if (!draft.category) return;
    const id = createConcern({
      category: draft.category,
      title: draft.title,
      body: draft.body,
      optionA: a.text,
      optionB: b.text,
    });
    router.push(`/concerns/${id}`);
  }

  return (
    <PageMain>
      {step.name === "form" && (
        <ConcernForm
          draft={draft}
          onChange={setDraft}
          onSubmit={() => review()}
          isChecking={isChecking}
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
        />
      )}
      {step.name === "ask" && (
        <AskAgain
          question={step.question}
          onAnswer={review}
          isChecking={isChecking}
        />
      )}
      {step.name === "rejected" && (
        <Rejected onRewrite={() => goTo({ name: "form" })} />
      )}
      {step.name === "blocked" && <Blocked />}
    </PageMain>
  );
}
