import {
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "react-router";
import { addComment } from "@/lib/api";
import { commentThreads } from "@/lib/comment-threads";
import { showToast } from "@/lib/toast";
import { isClosing } from "@/lib/trial";
import { maxLengths, type CaseComment, type CaseDetail } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { useUser } from "@/lib/use-user";
import { Button, ButtonLink } from "./button";
import { Chip, ChoiceChip } from "./chip";
import { ErrorText, Field } from "./field";
import { Locked } from "./locked";
import { SectionTitle } from "./page-main";

// 화면에 보이는 부분
type CommentText = Pick<CaseComment, "nickname" | "choice" | "body"> & {
  isAuthor?: boolean;
};

export function CommentSection({
  concern,
  query,
}: {
  concern: CaseDetail;
  query: UseQueryResult<{ items: CaseComment[] }>;
}) {
  const { pathname } = useLocation();
  const user = useUser();

  if (!user.data?.user) {
    return (
      <section className="flex min-w-0 flex-col gap-2 py-2">
        <SectionTitle>댓글 {concern.commentCount}</SectionTitle>
        {user.data ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-3 border-ink bg-surface px-5 py-4">
            <p className="leading-[27px]">
              댓글은 로그인해야 보고 쓸 수 있어요.
            </p>
            <ButtonLink to={`/login?next=${pathname}`}>로그인하기</ButtonLink>
          </div>
        ) : user.isError ? (
          <Button variant="light" onClick={() => user.refetch()}>
            로그인 상태 다시 확인
          </Button>
        ) : (
          <p role="status">로그인 상태를 확인하고 있어요.</p>
        )}
      </section>
    );
  }
  if (!concern.viewer.canSeeResult) return <LockedComments concern={concern} />;

  return (
    <section className="flex min-w-0 flex-col gap-2 py-2">
      <SectionTitle>댓글 {concern.commentCount}</SectionTitle>
      {query.data?.items.length === 0 ? (
        <p className="py-4 leading-[27px] text-ink-soft">아직 댓글이 없어요.</p>
      ) : query.data ? (
        <ul>
          {commentThreads(query.data.items).map(({ root, replies }) => (
            <CommentThread
              key={root.id}
              concernId={concern.id}
              root={root}
              replies={replies}
            />
          ))}
        </ul>
      ) : query.isFetching ? (
        <p role="status" className="py-4 leading-[27px] text-ink-soft">
          댓글을 불러오는 중이에요.
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 py-2">
          <ErrorText>댓글을 불러오지 못했어요.</ErrorText>
          <Button variant="light" onClick={() => query.refetch()}>
            다시 시도하기
          </Button>
        </div>
      )}
      <CommentForm key={concern.id} concernId={concern.id} />
    </section>
  );
}

type ThreadComment = CommentText & Pick<CaseComment, "id">;

function CommentThread({
  concernId,
  root,
  replies,
}: {
  concernId: number;
  root: ThreadComment;
  replies: ThreadComment[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-4">
      <CommentContent comment={root} />
      <button
        type="button"
        className="min-h-11 cursor-pointer text-sm font-bold underline underline-offset-4"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "답글 취소" : "답글 달기"}
      </button>
      {(open || replies.length > 0) && (
        <div className="ml-3 border-l-4 border-solid border-ink pl-4 sm:ml-8 sm:pl-5">
          <ul>
            {replies.map((reply) => (
              <li key={reply.id} className="py-3">
                <CommentContent comment={reply} />
              </li>
            ))}
          </ul>
          {open && (
            <CommentForm
              concernId={concernId}
              parent={root}
              onSaved={() => setOpen(false)}
            />
          )}
        </div>
      )}
    </li>
  );
}

export function CommentItem({ comment }: { comment: CommentText }) {
  return (
    <li className="py-4">
      <CommentContent comment={comment} />
    </li>
  );
}

function CommentContent({ comment }: { comment: CommentText }) {
  return (
    <div className="flex items-start gap-3.5 max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:items-center max-sm:gap-x-2 max-sm:gap-y-1.5">
      {comment.isAuthor ? (
        <Chip>의뢰인</Chip>
      ) : (
        comment.choice && <ChoiceChip choice={comment.choice} />
      )}
      <div className="min-w-0 max-sm:contents">
        <p className="text-[15px] leading-6 font-bold">{comment.nickname}</p>
        <p className="col-span-full leading-[27px] whitespace-pre-line">{comment.body}</p>
      </div>
    </div>
  );
}

// 흐리게 깔아 두는 가짜 댓글입니다. 진짜 댓글은 여기에 넣지 않습니다.
const previewComments: ThreadComment[] = [
  {
    id: 1,
    nickname: "익명의 수달",
    choice: "A",
    body: "저라면 먼저 만나서 솔직하게 이야기할 것 같아요.",
  },
  {
    id: 2,
    nickname: "익명의 토끼",
    isAuthor: true,
    choice: null,
    body: "그렇게 생각해 볼 수도 있겠네요. 감사합니다!",
  },
  {
    id: 3,
    nickname: "익명의 고양이",
    choice: "B",
    body: "조금 더 시간을 두고 생각해 보는 건 어떨까요?",
  },
];

function LockedComments({ concern }: { concern: CaseDetail }) {
  const now = useNow([concern]);
  const hasComments = concern.commentCount > 0;
  const message = isClosing(concern, now) ? (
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
      <SectionTitle>댓글 {concern.commentCount}</SectionTitle>
      {hasComments ? (
        <Locked
          preview={
            <ul>
              <CommentThread
                concernId={concern.id}
                root={previewComments[0]}
                replies={concern.commentCount > 1 ? [previewComments[1]] : []}
              />
              {concern.commentCount > 2 && (
                <CommentThread
                  concernId={concern.id}
                  root={previewComments[2]}
                  replies={[]}
                />
              )}
            </ul>
          }
        >
          <div className="rounded-[14px] border-3 border-ink bg-white px-6 py-4 leading-[27px] shadow-card">
            {message}
          </div>
        </Locked>
      ) : (
        <div className="rounded-[14px] border-3 border-ink bg-surface px-5 py-[30px] text-center leading-[27px]">
          {message}
        </div>
      )}
    </section>
  );
}

function CommentForm({
  concernId,
  parent,
  onSaved,
}: {
  concernId: number;
  parent?: Pick<CaseComment, "id" | "nickname">;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const save = useMutation({
    mutationFn: (body: string) =>
      addComment(concernId, { body, parentId: parent?.id }),
    onSuccess: async (_, submitted) => {
      setText((current) => (current.trim() === submitted ? "" : current));
      showToast(parent ? "답글을 남겼어요." : "댓글을 남겼어요.");
      // 홈과 목록 카드의 댓글 수도 다음에 볼 때 새로 받습니다.
      void queryClient.invalidateQueries({ queryKey: ["cases"] });
      await queryClient.invalidateQueries({ queryKey: ["case", concernId] });
      onSaved?.();
    },
  });

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (text.trim() === "" || save.isPending) return;
    save.mutate(text.trim());
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={save.isPending} className="min-w-0">
        <Field
          label={parent ? `${parent.nickname}님에게 답글 쓰기` : "댓글 쓰기"}
          rows={2}
          value={text}
          onChange={setText}
          placeholder={parent ? "답글을 입력하세요" : "한마디 보태기"}
          maxLength={maxLengths.comment}
          error={save.error?.message}
        />
        <Button
          type="submit"
          disabled={save.isPending || text.trim() === ""}
          className="my-[18px] w-full sm:w-[140px]"
        >
          {save.isPending
            ? "남기는 중"
            : parent
              ? "답글 남기기"
              : "댓글 남기기"}
        </Button>
      </fieldset>
    </form>
  );
}
