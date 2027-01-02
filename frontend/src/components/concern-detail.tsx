import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  ApiError,
  deleteCase,
  getCase,
  getComments,
  readyFeatures,
} from "@/lib/api";
import { showToast } from "@/lib/toast";
import { getRefetchInterval, isClosing, toCaseNumber, voteKeys } from "@/lib/trial";
import type { CaseDetail } from "@/lib/types";
import { useUser } from "@/lib/use-user";
import { useNow } from "@/lib/use-now";
import { Button, ButtonLink } from "./button";
import { CategoryChip } from "./chip";
import { CommentSection } from "./comment-section";
import type { ListState } from "./concern-card";
import { ConfirmDialog } from "./confirm-dialog";
import { JudgeCard } from "./judge-card";
import { JuryPanel } from "./jury-panel";
import { NoticeCard } from "./notice-card";
import { PageMain, PageTitle, SectionTitle } from "./page-main";
import { PageStatus } from "./page-status";
import { Stamp } from "./stamp";

export function ConcernDetail({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["case", id],
    queryFn: () => getCase(id),
    refetchInterval: ({ state }) => {
      const item = state.data;
      // 판결이 먼저 공개되고 AI가 뒤이어 새 문장을 저장합니다.
      if (item?.result === "NEITHER" && item.decision === "둘 다 아니다" &&
          Date.now() < Date.parse(item.closesAt) + 180_000) return 10_000;
      return getRefetchInterval(item ? [item] : []);
    },
  });
  const concern = query.data;
  const now = useNow(concern && [concern]);
  const user = useUser();
  const comments = useQuery({
    queryKey: ["case", id, "comments", user.data?.user?.id],
    queryFn: () => getComments(id),
    enabled: Boolean(user.data?.user && concern?.viewer.canSeeResult),
  });

  // 보는 사이에 재판이 끝나거나 연장되면 댓글과 목록도 새로 받습니다.
  const closesAt = concern?.closesAt;
  const status = concern?.status;
  const decision = concern?.decision;
  const previous = useRef({ closesAt, status, decision });
  useEffect(() => {
    const before = previous.current;
    previous.current = { closesAt, status, decision };
    if (!before.status) return;
    if (before.status === status && before.closesAt === closesAt && before.decision === decision) return;
    void queryClient.invalidateQueries({ queryKey: ["case", id, "comments"] });
    void queryClient.invalidateQueries({ queryKey: ["cases"] });
  }, [queryClient, id, closesAt, status, decision]);

  if (isNotFound(query.error)) return <ConcernNotFound />;
  if (!concern) return <PageStatus queries={[query]} />;

  return (
    <PageMain>
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
        <article className="flex min-w-0 flex-col gap-4">
          <BackToList isOpen={concern.status === "OPEN"} />
          <div className="flex items-center gap-3">
            <CategoryChip category={concern.category} />
            <span className="text-[15px] leading-6 text-ink-soft">
              {toCaseNumber(concern.id, concern.createdAt)} ·{" "}
              {concern.authorNickname}
              {concern.viewer.isAuthor && " (나)"}
            </span>
          </div>
          <div className="text-balance max-sm:[&>h1]:text-[28px] max-sm:[&>h1]:leading-9">
            <PageTitle>{concern.title}</PageTitle>
          </div>
          <p className="leading-[27px] whitespace-pre-line">{concern.body}</p>

          {concern.viewer.canVote && !isClosing(concern, now) && (
            <a href="#jury" className="self-start font-bold underline underline-offset-4 lg:hidden">
              투표로 이동 ↓
            </a>
          )}

          {concern.status === "CLOSED" && (
            <FinalDecision concern={concern} />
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

        <aside id="jury" tabIndex={-1} aria-label="배심원석" className="flex min-w-0 scroll-mt-4 flex-col gap-6 lg:row-span-2">
          {isClosing(concern, now) && (query.isRefetchError || now - Date.parse(concern.closesAt) >= 60_000) && (
            <div className="flex flex-col gap-3 rounded-xl border-2 border-ink bg-surface p-4">
              <p role="status">
                {query.isRefetchError
                  ? "결과를 불러오지 못했어요. 자동으로 다시 확인할게요."
                  : "마감 처리가 늦어지고 있어요. 결과가 나오면 자동으로 표시돼요."}
              </p>
              <Button variant="light" disabled={query.isFetching} onClick={() => query.refetch()}>
                {query.isFetching ? "확인하는 중" : "결과 다시 확인"}
              </Button>
            </div>
          )}
          <JuryPanel concern={concern} now={now} />
          {concern.viewer.isAuthor && readyFeatures.deleteCase && (
            <DeleteButton id={id} />
          )}
        </aside>

        <CommentSection concern={concern} query={comments} />
      </div>
    </PageMain>
  );
}

// 목록에서 들어왔으면 뒤로 가서 고른 조건, 더 본 고민, 스크롤 위치가 그대로 남습니다.
function BackToList({ isOpen }: { isOpen: boolean }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const listPath = (state as ListState | null)?.listPath;

  return (
    <Link
      to={listPath ?? (isOpen ? "/concerns" : "/concerns?status=closed")}
      onClick={(event) => {
        // 새 탭으로 열 때는 링크 그대로 둡니다.
        if (!listPath || event.metaKey || event.ctrlKey || event.shiftKey) {
          return;
        }
        event.preventDefault();
        void navigate(-1);
      }}
      className="self-start leading-[27px] font-medium text-ink-soft hover:text-ink"
    >
      ← {listPath?.split("?")[0] === "/my" ? "내 활동" : "고민 목록"}
    </Link>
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

function FinalDecision({ concern }: { concern: CaseDetail }) {
  const { result, votes, opinions } = concern;
  if (!result || !votes) return null;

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
            {opinions.map((opinion, index) => (
              <p key={index}>“{opinion}”</p>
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
      showToast("고민을 삭제했어요.");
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
