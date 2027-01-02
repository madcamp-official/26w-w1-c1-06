import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Button, ButtonLink } from "@/components/button";
import { LoginBox } from "@/components/login-box";
import { NoticeCard } from "@/components/notice-card";
import { PageStatus } from "@/components/page-status";
import { Stamp } from "@/components/stamp";
import { assignCase, assignmentHistory } from "@/lib/random-case";
import { categories, categoryLabels } from "@/lib/types";
import { useUser } from "@/lib/use-user";

const MIN_ROLL_MS = 1900;
const ASSIGNED_DISPLAY_MS = 1000;

export function RandomCasePage() {
  const user = useUser();
  const { pathname, search } = useLocation();
  if (!user.data) return <PageStatus queries={[user]} />;
  if (!user.data.user) return <LoginBox next={pathname + search} />;
  return (
    <main className="random-case-page flex flex-1 items-center px-6 py-8">
      <Assignment key={search} userId={user.data.user.id} />
    </main>
  );
}

function Assignment({ userId }: { userId: number }) {
  const [params] = useSearchParams();
  const { key, state } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const category = categories.find((c) => c === params.get("category")) ?? null;
  const currentId = Number(params.get("exclude"));
  const [history] = useState(() => assignmentHistory(userId));
  const query = useQuery({
    queryKey: ["assignment", userId, key],
    queryFn: async ({ signal }) => {
      const excluded = new Set(history.ids);
      if (currentId) excluded.add(currentId);
      const [result] = await Promise.all([
        assignCase(category, excluded, signal),
        new Promise((resolve) => setTimeout(resolve, MIN_ROLL_MS)),
      ]);
      return result;
    },
    gcTime: 0,
    staleTime: Infinity,
  });

  const selected = query.data;
  const { refetch } = query;
  useEffect(() => {
    if (!selected) return;
    const timer = setTimeout(() => {
      if (Date.parse(selected.closesAt) <= Date.now()) {
        void refetch();
        return;
      }
      history.ids.add(selected.id);
      history.save();
      client.setQueryData(["case", selected.id], selected);
      void navigate(`/concerns/${selected.id}`, {
        replace: true,
        state: { ...state, assigned: true, assignedCategory: category },
      });
    }, ASSIGNED_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [selected, history, navigate, category, state, client, refetch]);

  const all = new URLSearchParams(params);
  all.delete("category");
  return (
    <div className="mx-auto flex min-h-72 w-full max-w-md flex-col items-center justify-center gap-6">
      {query.isPaused || query.isError ? (
        <NoticeCard title="사건을 배정하지 못했어요" description="연결을 확인하고 다시 시도해 주세요.">
          <Button onClick={() => refetch()}>다시 시도하기</Button>
        </NoticeCard>
      ) : query.isFetching || selected ? (
        <div role="status" className="flex flex-col items-center gap-10">
          {selected && !query.isFetching ? (
            <div className="mb-10">
              <Stamp large>배심원 배정 완료</Stamp>
            </div>
          ) : (
            <>
              <RollingDice />
              <h1 className="font-title text-2xl">사건을 배정하고 있어요</h1>
            </>
          )}
        </div>
      ) : (
        <NoticeCard
          title="새로 참여할 재판이 없어요"
          description={category ? `${categoryLabels[category]} 외의 다른 고민도 살펴보세요.` : "이미 배정받은 사건은 목록에서 다시 볼 수 있어요."}
        >
          {category && (
            <ButtonLink replace to={{ pathname: "/random", search: all.toString() }} state={state}>
              전체에서 배정받기
            </ButtonLink>
          )}
        </NoticeCard>
      )}
      <ButtonLink to={state?.listPath ?? "/concerns"} variant="light">고민 목록으로</ButtonLink>
    </div>
  );
}

// 각 숫자는 실제 주사위처럼 마주 보는 면의 합이 7입니다.
const dicePips = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

function RollingDice() {
  return (
    <span aria-hidden="true" className="dice-scene">
      <span className="dice-shadow" />
      <span className="dice-cube">
        {dicePips.map((pips, face) => (
          <span key={face} className="dice-face">
            {pips.map((pip) => (
              <span key={pip} className="dice-pip" style={{ gridArea: `${Math.ceil(pip / 3)} / ${(pip - 1) % 3 + 1}` }} />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
