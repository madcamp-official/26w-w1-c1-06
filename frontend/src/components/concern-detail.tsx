import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, deleteCase, getCase, getComments } from "@/lib/api";
import { isClosing, toCaseNumber, voteKeys } from "@/lib/trial";
import type { CaseComment, CaseDetail } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { Button, ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { CommentSection } from "./comment-section";
import { ConfirmDialog } from "./confirm-dialog";
import { JudgeCard } from "./judge-card";
import { JuryPanel } from "./jury-panel";
import { NoticeCard } from "./notice-card";
import { PageMain, PageTitle, SectionTitle } from "./page-main";
import { PageStatus } from "./page-status";
import { Stamp } from "./stamp";

export function ConcernDetail({ id }: { id: number }) {
  const now = useNow();
  const query = useQuery({
    queryKey: ["case", id],
    queryFn: () => getCase(id),
    // 마감 직후에는 결과가 나올 때까지 10초마다 다시 확인합니다.
    refetchInterval: ({ state }) =>
      state.data && isClosing(state.data, Date.now()) ? 10_000 : false,
  });
  const concern = query.data;
  const comments = useQuery({
    queryKey: ["case", id, "comments"],
    queryFn: () => getComments(id),
    enabled: Boolean(concern?.viewer.canSeeResult),
  });

  if (isNotFound(query.error)) return <ConcernNotFound />;
  if (!concern) return <PageStatus queries={[query]} />;

  return (
    <PageMain>
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
        <article className="flex min-w-0 flex-col gap-4">
          <Link
            to={
              concern.status === "OPEN" ? "/concerns" : "/concerns?status=closed"
            }
            className="self-start leading-[27px] font-medium text-ink-soft hover:text-ink"
          >
            ← 고민 목록
          </Link>
          <div className="flex items-center gap-3">
            <CategoryChip category={concern.category} />
            <span className="text-[15px] leading-6 text-ink-soft">
              {toCaseNumber(concern.id, concern.createdAt)} ·{" "}
              {concern.authorNickname}
              {concern.viewer.isAuthor && " (나)"}
            </span>
          </div>
          <div className="text-balance">
            <PageTitle>{concern.title}</PageTitle>
          </div>
          <p className="leading-[27px] whitespace-pre-line">{concern.body}</p>

          {concern.status === "CLOSED" && (
            <FinalDecision
              concern={concern}
              comments={comments.data?.items ?? []}
            />
          )}

          <div className="pt-3">
            <SectionTitle>두 재판관의 판결</SectionTitle>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <JudgeCard
              side="A"
              option={concern.optionA}
              opinion={concern.verdictA}
            />
            <JudgeCard
              side="B"
              option={concern.optionB}
              opinion={concern.verdictB}
            />
          </div>
        </article>

        <aside className="flex flex-col gap-6 lg:row-span-2">
          <JuryPanel concern={concern} now={now} />
          {concern.viewer.isAuthor && <DeleteButton id={id} />}
        </aside>

        <CommentSection concern={concern} query={comments} />
      </div>
    </PageMain>
  );
}

// 숫자가 아닌 주소(/concerns/abc)로 들어와도 없는 고민으로 봅니다.
function isNotFound(error: Error | null): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "NOT_FOUND" || error.code === "VALIDATION_ERROR")
  );
}

function ConcernNotFound() {
  return (
    <PageMain>
      <div className="mx-auto w-full max-w-[440px]">
        <NoticeCard
          title="고민을 찾을 수 없어요"
          description="삭제됐거나 없는 고민이에요."
        >
          <ButtonLink to="/concerns">고민 목록으로 가기</ButtonLink>
        </NoticeCard>
      </div>
    </PageMain>
  );
}

const resultTexts = { A: "A를", B: "B를", NEITHER: "둘 다 아니다를" };

function FinalDecision({
  concern,
  comments,
}: {
  concern: CaseDetail;
  comments: CaseComment[];
}) {
  const { result, votes } = concern;
  if (!result || !votes) return null;

  // "둘 다 아니다"로 끝나면 배심원이 낸 최근 의견 2개를 함께 보여 줍니다.
  const opinions =
    result === "NEITHER"
      ? comments.filter((comment) => comment.type === "OPINION").slice(0, 2)
      : [];

  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-[14px] border-3 border-ink bg-white px-6 py-[26px] shadow-card">
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
        <h2 className="text-[15px] leading-6 font-bold text-stamp">
          배심원 최종 결정
        </h2>
        <p className="font-title text-[32px] leading-10">{concern.decision}</p>
        <p className="leading-[27px]">
          배심원 {concern.voteCount}명 중 {votes[voteKeys[result]]}명이{" "}
          {resultTexts[result]} 골랐어요.
        </p>
        {opinions.length > 0 && (
          <div className="leading-[27px]">
            <p>배심원이 낸 의견:</p>
            {opinions.map((opinion) => (
              <p key={opinion.id}>“{opinion.body}”</p>
            ))}
          </div>
        )}
      </div>
      <Stamp>판결완료</Stamp>
    </section>
  );
}

// 내가 쓴 고민에만 보입니다.
function DeleteButton({ id }: { id: number }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isConfirming, setIsConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteCase(id),
    onSuccess: async () => {
      await navigate("/my");
      queryClient.removeQueries({ queryKey: ["case", id] });
      await queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
  });

  return (
    <>
      <Button
        variant="light"
        onClick={() => {
          remove.reset();
          setIsConfirming(true);
        }}
      >
        고민 삭제하기
      </Button>
      {isConfirming && (
        <ConfirmDialog
          title="이 고민을 삭제할까요?"
          description="투표와 댓글도 모두 지워지고 되돌릴 수 없어요."
          cancelText="취소"
          confirmText={remove.isPending ? "삭제하는 중" : "삭제하기"}
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => remove.mutate()}
          isBusy={remove.isPending}
          error={remove.error?.message}
        />
      )}
    </>
  );
}
