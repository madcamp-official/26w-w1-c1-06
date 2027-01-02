import { ReviewProgress } from "../status-messages";
import { useState } from "react";
import {
  isSameOption,
  sameOptionError,
  type DraftOption,
} from "@/lib/draft";
import { maxLengths, type Category } from "@/lib/types";
import { Button } from "../button";
import { CategoryChip, Chip } from "../chip";
import { ErrorText, Field } from "../field";
import { PageTitle } from "../page-main";

// 누가 선택지를 썼는지에 따라 제목과 설명이 달라집니다.
function getHeading(a: DraftOption, b: DraftOption) {
  if (a.isFromAi && b.isFromAi) {
    return {
      title: "AI가 선택지를 제안했어요",
      description:
        "고민을 읽고 두 입장으로 나눠 봤어요. 내 생각과 다르면 수정해 주세요.",
    };
  }
  if (a.isFromAi || b.isFromAi) {
    return {
      title: `선택지 ${a.isFromAi ? "A" : "B"}는 AI가 제안했어요`,
      description:
        "비워 둔 칸을 AI가 채웠어요. 내 생각과 다르면 수정해 주세요.",
    };
  }
  return {
    title: "이 선택지로 재판을 열까요?",
    description: "재판이 시작되기 전에 마지막으로 확인해 주세요.",
  };
}

export function ConfirmOptions({
  category,
  title,
  a,
  b,
  onChange,
  onBack,
  onOpen,
  isOpening,
  error,
}: {
  category: Category;
  title: string;
  a: DraftOption;
  b: DraftOption;
  onChange: (a: DraftOption, b: DraftOption) => void;
  onBack: () => void;
  onOpen: () => void;
  isOpening: boolean;
  error: string;
}) {
  const [editing, setEditing] = useState<"A" | "B" | null>(null);
  // 수정해도 제목은 처음 그대로 둡니다.
  const [heading] = useState(() => getHeading(a, b));
  const isSame = isSameOption(a.text, b.text);

  return (
    <>
      <PageTitle>{heading.title}</PageTitle>
      <p className="leading-[27px] text-ink-soft">{heading.description}</p>

      <div className="flex items-center gap-3 rounded-[14px] border-3 border-ink bg-surface px-5 py-4">
        <CategoryChip category={category} />
        <p className="leading-[27px] font-bold">{title}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <OptionCard
          side="A"
          option={a}
          isEditing={editing === "A"}
          isLocked={isOpening}
          onEdit={() => setEditing("A")}
          onSave={(option) => {
            onChange(option, b);
            setEditing(null);
          }}
        />
        <OptionCard
          side="B"
          option={b}
          isEditing={editing === "B"}
          isLocked={isOpening}
          onEdit={() => setEditing("B")}
          onSave={(option) => {
            onChange(a, option);
            setEditing(null);
          }}
        />
      </div>

      {isSame ? (
        <ErrorText>{sameOptionError}</ErrorText>
      ) : (
        error && <ErrorText>{error}</ErrorText>
      )}
      {isOpening && (
        <ReviewProgress>재판관들이 판결문을 쓰고 있어요. 30초쯤 걸릴 수 있어요.</ReviewProgress>
      )}
      <div className="flex gap-2.5">
        <Button
          className="w-[180px]"
          disabled={editing !== null || isOpening || isSame}
          onClick={onOpen}
        >
          {isOpening ? "여는 중" : "재판 열기"}
        </Button>
        <Button
          variant="light"
          className="w-[120px]"
          disabled={isOpening}
          onClick={onBack}
        >
          이전
        </Button>
      </div>
    </>
  );
}

const cardColors = { A: "bg-side-a-soft", B: "bg-side-b-soft" };

function OptionCard({
  side,
  option,
  isEditing,
  isLocked,
  onEdit,
  onSave,
}: {
  side: "A" | "B";
  option: DraftOption;
  isEditing: boolean;
  isLocked: boolean;
  onEdit: () => void;
  onSave: (option: DraftOption) => void;
}) {
  const [text, setText] = useState(option.text);

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const newText = text.trim();
    if (newText === "") return;
    // AI 제안을 고치면 직접 쓴 선택지가 됩니다.
    onSave(newText === option.text ? option : { text: newText, isFromAi: false });
  }

  return (
    <section
      className={`flex flex-col gap-3.5 rounded-[14px] border-3 border-ink px-6 py-[22px] shadow-card ${cardColors[side]}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-title text-[22px] leading-8">선택지 {side}</h2>
        {option.isFromAi ? (
          <Chip>AI 제안</Chip>
        ) : (
          <Chip className="bg-white">직접 작성</Chip>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          <Field
            label={`선택지 ${side}`}
            hideLabel
            value={text}
            onChange={setText}
            maxLength={maxLengths.option}
          />
          <Button
            type="submit"
            disabled={text.trim() === ""}
            className="w-[120px] self-end"
          >
            수정 완료
          </Button>
        </form>
      ) : (
        <>
          <p className="flex-1 text-2xl leading-[34px] font-bold">
            {option.text}
          </p>
          <Button
            variant="light"
            className="w-[120px] self-end"
            disabled={isLocked}
            onClick={() => {
              setText(option.text);
              onEdit();
            }}
          >
            수정하기
          </Button>
        </>
      )}
    </section>
  );
}
