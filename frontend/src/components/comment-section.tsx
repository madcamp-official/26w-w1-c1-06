import { useLocation } from "react-router";
import { useState } from "react";
import type { Comment, Concern } from "@/lib/concerns";
import { addComment } from "@/lib/store";
import { Button, ButtonLink } from "./button";
import { SideChip } from "./chip";
import { Field } from "./field";
import { Locked } from "./locked";

// 댓글은 투표한 뒤에 열립니다. 그 전에는 흐린 모습만 보이고, 재판이 끝나면 누구나 볼 수 있습니다.
export function CommentSection({
  concern,
  isOpen,
  isLoggedIn,
}: {
  concern: Concern;
  isOpen: boolean;
  isLoggedIn: boolean;
}) {
  const { pathname } = useLocation();

  if (isOpen && !concern.myVote) return <LockedComments concern={concern} />;

  return (
    <section className="flex min-w-0 flex-col gap-2 py-2">
      <h2 className="text-2xl leading-[34px] font-bold">
        의견과 댓글 {concern.commentCount}
      </h2>
      {isLoggedIn ? (
        <CommentForm concernId={concern.id} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-4">
          <p className="leading-[27px]">댓글은 로그인해야 쓸 수 있어요.</p>
          <ButtonLink to={`/login?next=${pathname}`}>로그인하기</ButtonLink>
        </div>
      )}
      <ul>
        {concern.comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </ul>
    </section>
  );
}

function CommentItem({ comment }: { comment: Comment }) {
  return (
    <li className="flex items-start gap-3.5 border-b border-line py-4">
      {comment.side && <SideChip side={comment.side} />}
      <div className="min-w-0">
        <p className="text-[15px] leading-6 font-bold">{comment.authorName}</p>
        <p className="leading-[27px] whitespace-pre-line">{comment.text}</p>
      </div>
    </li>
  );
}

// 흐리게 깔아 두는 가짜 댓글입니다. 진짜 댓글은 여기에 넣지 않습니다.
const previewComments: Comment[] = [
  {
    id: 1,
    authorName: "익명의 배심원",
    side: "A",
    text: "투표하면 배심원들의 의견을 읽을 수 있어요.",
  },
  {
    id: 2,
    authorName: "익명의 배심원",
    side: "NEITHER",
    text: "다른 생각이 있다면 직접 남길 수도 있어요.",
  },
  {
    id: 3,
    authorName: "익명의 배심원",
    side: "B",
    text: "먼저 내 생각대로 하나를 골라 보세요.",
  },
];

function LockedComments({ concern }: { concern: Concern }) {
  const hasComments = concern.commentCount > 0;
  const message = concern.isMine ? (
    <p className="font-bold">재판이 끝나면 비율과 댓글이 열려요.</p>
  ) : (
    <>
      <p className="text-ink-soft">내 생각대로 먼저 골라 보세요.</p>
      <p className="font-bold">
        {hasComments
          ? "투표하면 비율과 댓글이 열려요."
          : "투표하면 첫 댓글을 남길 수 있어요."}
      </p>
    </>
  );

  return (
    <section className="flex min-w-0 flex-col gap-2 py-2">
      <h2 className="text-2xl leading-[34px] font-bold">
        의견과 댓글 {concern.commentCount}
      </h2>
      {hasComments ? (
        <Locked
          preview={
            <ul>
              {previewComments.map((comment) => (
                <CommentItem key={comment.id} comment={comment} />
              ))}
            </ul>
          }
        >
          <div className="rounded-2xl bg-white px-6 py-4 leading-[27px] shadow-card">
            {message}
          </div>
        </Locked>
      ) : (
        <div className="rounded-2xl bg-surface px-5 py-[30px] text-center leading-[27px]">
          {message}
        </div>
      )}
    </section>
  );
}

function CommentForm({ concernId }: { concernId: number }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (text.trim() === "" || status === "saving") return;
    setStatus("saving");
    try {
      await addComment(concernId, text.trim());
      setText("");
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field
        label="댓글 쓰기"
        rows={2}
        value={text}
        onChange={setText}
        placeholder="한마디 보태기"
        maxLength={300}
        error={
          status === "failed"
            ? "댓글을 남기지 못했어요. 다시 시도해 주세요."
            : ""
        }
      />
      <Button
        type="submit"
        disabled={status === "saving"}
        className="my-[18px] w-[140px]"
      >
        {status === "saving" ? "남기는 중" : "댓글 남기기"}
      </Button>
    </form>
  );
}
