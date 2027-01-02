// 백엔드가 준비되기 전까지 쓰는 가짜 서버입니다. docs/api-spec.md와 똑같은 모양으로 답합니다.
// 데이터를 브라우저(localStorage)에 저장하고, 하루가 지나면 처음 상태로 돌아갑니다.
// 백엔드에 연결한 뒤에는 mock 폴더를 지우면 됩니다.
//
// 주소 끝에 아래를 붙이면 다른 상황을 볼 수 있습니다. 예: /concerns?mock=fail
//   ?mock=slow  응답이 3초 걸립니다.
//   ?mock=fail  요청마다 처음 한 번은 실패하고, 다시 시도하면 성공합니다.
import {
  maxLengths,
  type CaseCard,
  type CaseComment,
  type CaseDetail,
  type CaseStatus,
  type Category,
  type Choice,
  type Draft,
  type DraftInput,
  type ReviewResult,
  type VoteCounts,
} from "../types";
import { defaultVerdicts, findProblem, suggestedOptions } from "./review";
import { MY_NICKNAME, seeds } from "./seeds";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const PAGE_SIZE = 9;
const STORAGE_KEY = "concern-court-api-v3";

type MockCase = {
  id: number;
  category: Category;
  title: string;
  body: string;
  optionA: string;
  optionB: string;
  verdictA: string;
  verdictB: string;
  authorNickname: string;
  status: CaseStatus;
  result: Choice | null;
  decision: string | null;
  newVerdict: string | null;
  extended: boolean;
  votes: VoteCounts;
  commentCount: number;
  comments: CaseComment[];
  opinions: { choice: Choice; body: string }[]; // 최신순
  createdAt: number;
  closesAt: number;
  isMine: boolean;
  myChoice: Choice | null;
};

type MockDraft = Draft & { isAsking: boolean };

type Database = {
  createdAt: number;
  isLoggedIn: boolean;
  cases: MockCase[];
  draft: MockDraft | null;
  today: { date: string; caseId: number } | null;
  nextId: number;
};

class MockError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const notFound = () =>
  new MockError(404, "NOT_FOUND", "고민을 찾을 수 없어요.");

// ---------- 요청 받기 ----------

const failedOnce = new Set<string>();

export async function mockFetch(
  method: string,
  path: string,
  body?: object,
): Promise<Response> {
  const mode = new URLSearchParams(window.location.search).get("mock");
  const isAi = path.startsWith("/api/drafts");
  await new Promise((resolve) =>
    setTimeout(resolve, mode === "slow" ? 3000 : isAi ? 1000 : 200),
  );

  const key = `${method} ${path}`;
  if (mode === "fail" && path !== "/api/me" && !failedOnce.has(key)) {
    failedOnce.add(key);
    if (!isAi) throw new TypeError("연결 실패 (연습용)");
    return Response.json(
      { code: "AI_UNAVAILABLE", message: "잠시 후 다시 시도해 주세요." },
      { status: 503 },
    );
  }

  const db = loadDatabase();
  closeTrials(db);
  try {
    const url = new URL(path, window.location.origin);
    const { status, data } = route(db, method, url, body);
    return status === 204
      ? new Response(null, { status })
      : Response.json(data, { status });
  } catch (error) {
    if (!(error instanceof MockError)) throw error;
    const { code, message, status } = error;
    return Response.json({ code, message }, { status });
  } finally {
    saveDatabase(db);
  }
}

// 로그인 상태를 정합니다. 가짜 서버만 쓸 때는 구글 로그인 대신 부릅니다.
export function setMockLogin(isLoggedIn: boolean) {
  const db = loadDatabase();
  db.isLoggedIn = isLoggedIn;
  saveDatabase(db);
}

type Result = { status: number; data?: unknown };
const ok = (data: unknown): Result => ({ status: 200, data });

function route(
  db: Database,
  method: string,
  url: URL,
  body: unknown,
): Result {
  const [, , resource, id, action] = url.pathname.split("/");

  switch (`${method} ${resource}`) {
    case "GET me":
      if (id === "cases") {
        requireLogin(db);
        return ok({ items: sortMine(db.cases.filter((c) => c.isMine), db) });
      }
      if (id === "votes") {
        requireLogin(db);
        return ok({ items: sortMine(db.cases.filter((c) => c.myChoice), db) });
      }
      return ok({
        user: db.isLoggedIn ? { id: 7, nickname: MY_NICKNAME } : null,
      });

    case "POST auth":
      db.isLoggedIn = false;
      return { status: 204 };

    case "GET cases": {
      if (!id) return ok(listCases(db, url.searchParams));
      if (id === "today") {
        const today = pickToday(db);
        return ok({ item: today && toCard(today, db) });
      }
      if (id === "top10") {
        const open = db.cases.filter((c) => c.status === "OPEN");
        // 투표수가 같으면 댓글이 많은 순서, 그것도 같으면 남은 시간이 적은 순서
        const top = open
          .sort(
            (a, b) =>
              countVotes(b) - countVotes(a) ||
              b.commentCount - a.commentCount ||
              a.closesAt - b.closesAt ||
              b.id - a.id,
          )
          .slice(0, 10);
        return ok({ items: top.map((c) => toCard(c, db)) });
      }
      const found = findCase(db, id);
      if (action !== "comments") return ok(toDetail(found, db));
      requireLogin(db);
      requireResult(found, db);
      return ok({
        items: [...found.comments].sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt),
        ),
      });
    }

    case "DELETE cases": {
      requireLogin(db);
      const found = findCase(db, id);
      if (!found.isMine) {
        throw new MockError(403, "NOT_AUTHOR", "내 고민만 삭제할 수 있어요.");
      }
      db.cases = db.cases.filter((c) => c !== found);
      return { status: 204 };
    }

    case "POST cases": {
      requireLogin(db);
      const found = findCase(db, id);
      if (action === "votes") {
        addVote(found, body as { choice: Choice; opinion?: string });
        return { status: 201, data: toDetail(found, db) };
      }
      requireResult(found, db);
      const input = body as { body: string; parentId?: number };
      checkLength(input.body, maxLengths.comment);
      const comment = addComment(db, found, input);
      return { status: 201, data: comment };
    }

    case "POST drafts": {
      requireLogin(db);
      if (!id) return ok(submitDraft(db, body as DraftInput));
      if (db.draft?.id !== Number(id)) throw notFound();
      if (action === "answer") {
        return ok(
          answerDraft(db, db.draft, (body as { answer: string }).answer),
        );
      }
      return publishDraft(
        db,
        db.draft,
        body as { optionA: string; optionB: string },
      );
    }
  }
  throw notFound();
}

function requireLogin(db: Database) {
  if (!db.isLoggedIn) {
    throw new MockError(401, "LOGIN_REQUIRED", "로그인이 필요해요.");
  }
}

function requireResult(found: MockCase, db: Database) {
  if (!canSeeResult(found, db)) {
    throw new MockError(403, "RESULT_HIDDEN", "투표하면 볼 수 있어요.");
  }
}

function checkLength(text: string | null, max: number, isOptional = false) {
  if (isOptional && text === null) return;
  if (!text || text.length > max) {
    throw new MockError(400, "VALIDATION_ERROR", "글자 수를 확인해 주세요.");
  }
}

// ---------- 고민 조회 ----------

function findCase(db: Database, id: string): MockCase {
  const found = db.cases.find((c) => c.id === Number(id));
  if (!found) throw notFound();
  return found;
}

const countVotes = ({ votes }: Pick<MockCase, "votes">) => votes.a + votes.b + votes.neither;

// 로그인 전에는 누구의 고민인지, 무엇에 투표했는지 알 수 없습니다.
const isMine = (c: MockCase, db: Database) => db.isLoggedIn && c.isMine;
const getMyChoice = (c: MockCase, db: Database) =>
  db.isLoggedIn ? c.myChoice : null;
const canSeeResult = (c: MockCase, db: Database) =>
  c.status !== "OPEN" || isMine(c, db) || getMyChoice(c, db) !== null;

function toCard(c: MockCase, db: Database): CaseCard {
  return {
    id: c.id,
    category: c.category,
    title: c.title,
    body: c.body,
    status: c.status,
    extended: c.extended,
    voteCount: countVotes(c),
    commentCount: c.commentCount,
    closesAt: new Date(c.closesAt).toISOString(),
    isMine: isMine(c, db),
    voted: getMyChoice(c, db) !== null,
    votes: c.status === "OPEN" ? null : c.votes,
    decision: c.decision,
  };
}

function toDetail(c: MockCase, db: Database): CaseDetail {
  const myChoice = getMyChoice(c, db);
  return {
    id: c.id,
    category: c.category,
    title: c.title,
    body: c.body,
    optionA: c.optionA,
    optionB: c.optionB,
    verdictA: c.verdictA,
    verdictB: c.verdictB,
    authorNickname: c.authorNickname,
    status: c.status,
    result: c.result,
    extended: c.extended,
    voteCount: countVotes(c),
    commentCount: c.commentCount,
    createdAt: new Date(c.createdAt).toISOString(),
    closesAt: new Date(c.closesAt).toISOString(),
    votes: canSeeResult(c, db) ? c.votes : null,
    decision: c.decision,
    opinions: c.opinions
      .filter((opinion) => opinion.choice === c.result)
      .slice(0, 2)
      .map((opinion) => opinion.body),
    viewer: {
      isAuthor: isMine(c, db),
      myChoice,
      canVote:
        db.isLoggedIn && c.status === "OPEN" && !c.isMine && myChoice === null,
      canSeeResult: canSeeResult(c, db),
    },
  };
}

function sortCases(cases: MockCase[], sort: string): MockCase[] {
  const latest = (c: MockCase) =>
    c.status === "OPEN" ? c.createdAt : c.closesAt;
  return [...cases].sort(
    (a, b) =>
      (sort === "votes" ? countVotes(b) - countVotes(a) : 0) ||
      latest(b) - latest(a),
  );
}

// 재판 중인 것이 먼저, 그 안에서는 투표수가 많은 순서
function sortMine(cases: MockCase[], db: Database): CaseCard[] {
  return sortCases(cases, "votes")
    .sort(
      (a, b) => Number(a.status !== "OPEN") - Number(b.status !== "OPEN"),
    )
    .map((c) => toCard(c, db));
}

function listCases(db: Database, query: URLSearchParams) {
  const isOpen = query.get("status") !== "closed";
  const category = query.get("category");
  const end = Number(query.get("page") ?? 1) * PAGE_SIZE;
  const found = sortCases(
    db.cases.filter(
      (c) =>
        (c.status === "OPEN") === isOpen &&
        (!category || c.category === category),
    ),
    query.get("sort") ?? "votes",
  );
  return {
    items: found.slice(end - PAGE_SIZE, end).map((c) => toCard(c, db)),
    hasMore: found.length > end,
  };
}

// 하루에 한 번(한국 시간 0시) 투표가 가장 많은 고민을 뽑습니다.
function pickToday(db: Database): MockCase | null {
  const date = new Date(Date.now() + 9 * HOUR).toISOString().slice(0, 10);
  const picked = db.cases.find((c) => c.id === db.today?.caseId);
  if (picked && db.today?.date === date) return picked;

  const open = db.cases.filter((c) => c.status === "OPEN");
  const first = sortCases(open, "votes")[0];
  db.today = first ? { date, caseId: first.id } : null;
  return first ?? null;
}

// ---------- 투표와 마감 ----------

const voteKeys = { A: "a", B: "b", NEITHER: "neither" } as const;

function addVote(
  found: MockCase,
  { choice, opinion }: { choice: Choice; opinion?: string },
) {
  if (found.isMine) {
    throw new MockError(403, "OWN_CASE", "내 고민에는 투표할 수 없어요.");
  }
  if (found.myChoice) {
    throw new MockError(409, "ALREADY_VOTED", "이미 투표한 고민이에요.");
  }
  if (found.status !== "OPEN" || Date.now() >= found.closesAt) {
    throw new MockError(409, "VOTING_CLOSED", "투표가 마감됐어요.");
  }
  checkLength(opinion ?? null, maxLengths.comment, choice !== "NEITHER");

  found.myChoice = choice;
  found.votes[voteKeys[choice]] += 1;
  if (opinion) found.opinions.unshift({ choice, body: opinion });
}

function addComment(
  db: Database,
  found: MockCase,
  { body, parentId = null }: { body: string; parentId?: number | null },
): CaseComment {
  // 답글은 같은 고민의 원댓글에만 달 수 있습니다.
  if (
    parentId !== null &&
    !found.comments.some((c) => c.id === parentId && c.parentId === null)
  ) {
    throw new MockError(404, "NOT_FOUND", "답글을 달 댓글을 찾을 수 없어요.");
  }
  const comment: CaseComment = {
    id: db.nextId++,
    parentId,
    nickname: MY_NICKNAME,
    isAuthor: found.isMine,
    choice: found.myChoice,
    body,
    createdAt: new Date().toISOString(),
  };
  found.comments.push(comment);
  found.commentCount += 1;
  return comment;
}

// 투표 시간이 끝난 재판을 마감합니다. 진짜 서버처럼 마감 직후 30초 동안은 처리 중입니다.
function closeTrials(db: Database) {
  for (const c of db.cases) {
    if (c.status !== "OPEN" || Date.now() < c.closesAt + 30_000) continue;

    const lastClose = c.createdAt + 3 * DAY;
    const now = Date.now();
    c.result = getWinner(c);
    if (!c.result && now < lastClose && (countVotes(c) > 0 || !c.extended)) {
      c.extended = true;
      c.closesAt = Math.min(now + 12 * HOUR, lastClose);
      continue;
    }
    c.status = c.result ? "CLOSED" : "DEFERRED";
    c.decision = getDecision(c);
  }
}

// 가장 많은 표를 받은 선택입니다. 0표이거나 동점이면 null입니다.
function getWinner({ votes }: MockCase): Choice | null {
  const choices = Object.keys(voteKeys) as Choice[];
  const most = Math.max(votes.a, votes.b, votes.neither);
  const winners = choices.filter((choice) => votes[voteKeys[choice]] === most);
  return winners.length === 1 ? winners[0] : null;
}

function getDecision(c: MockCase): string | null {
  if (c.result === "A") return c.optionA;
  if (c.result === "B") return c.optionB;
  return c.result && (c.newVerdict ?? "둘 다 아니다");
}

// ---------- 고민 접수 ----------

function submitDraft(db: Database, input: DraftInput): ReviewResult {
  checkLength(input.title, maxLengths.title);
  checkLength(input.body, maxLengths.body);
  checkLength(input.optionA, maxLengths.option, true);
  checkLength(input.optionB, maxLengths.option, true);

  const problem = findProblem(
    [input.title, input.body],
    input.optionA,
    input.optionB,
  );
  db.draft = null;
  if (problem) return problem;

  db.draft = {
    ...input,
    id: db.nextId++,
    optionA: input.optionA ?? suggestedOptions.optionA,
    optionB: input.optionB ?? suggestedOptions.optionB,
    optionAByAi: input.optionA === null,
    optionBByAi: input.optionB === null,
    isAsking: !input.optionA && !input.optionB && input.body.length < 20,
  };
  return toReviewResult(db.draft);
}

function toReviewResult({ isAsking, ...draft }: MockDraft): ReviewResult {
  return isAsking
    ? { outcome: "NEED_MORE", draftId: draft.id }
    : { outcome: "READY", draft };
}

function answerDraft(
  db: Database,
  draft: MockDraft,
  answer: string,
): ReviewResult {
  if (!draft.isAsking) {
    throw new MockError(409, "DRAFT_STATUS", "지금은 답할 수 없어요.");
  }
  checkLength(answer, maxLengths.answer);

  const problem =
    findProblem([answer], null, null) ??
    (answer.length < 5
      ? ({ outcome: "REJECTED", reason: "CANNOT_SPLIT" } as const)
      : null);
  if (problem) {
    db.draft = null;
    return problem;
  }
  draft.body = `${draft.body}\n${answer}`;
  draft.isAsking = false;
  return toReviewResult(draft);
}

function publishDraft(
  db: Database,
  draft: MockDraft,
  { optionA, optionB }: { optionA: string; optionB: string },
): Result {
  if (draft.isAsking) {
    throw new MockError(409, "DRAFT_STATUS", "먼저 질문에 답해 주세요.");
  }
  checkLength(optionA, maxLengths.option);
  checkLength(optionB, maxLengths.option);

  // 검사한 뒤에 고친 선택지가 있으면 다시 검사합니다.
  if (optionA !== draft.optionA || optionB !== draft.optionB) {
    const problem = findProblem([], optionA, optionB);
    if (problem) {
      db.draft = null;
      return ok(problem);
    }
  }

  const caseId = Math.max(0, ...db.cases.map((c) => c.id)) + 1;
  db.cases.push({
    id: caseId,
    category: draft.category,
    title: draft.title,
    body: draft.body,
    optionA,
    optionB,
    ...defaultVerdicts,
    authorNickname: MY_NICKNAME,
    status: "OPEN",
    result: null,
    decision: null,
    newVerdict: null,
    extended: false,
    votes: { a: 0, b: 0, neither: 0 },
    commentCount: 0,
    comments: [],
    opinions: [],
    createdAt: Date.now(),
    closesAt: Date.now() + DAY,
    isMine: true,
    myChoice: null,
  });
  db.draft = null;
  return { status: 201, data: { caseId } };
}

// ---------- 저장 ----------

const memory = new Map<string, Database>();

function loadDatabase(key = STORAGE_KEY): Database {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const db = JSON.parse(saved) as Database;
      if (Date.now() - db.createdAt < DAY) return db;
    }
  } catch {
    // 읽을 수 없으면 새로 만듭니다.
  }
  const cached = memory.get(key);
  return cached && Date.now() - cached.createdAt < DAY ? cached : createDatabase();
}

function saveDatabase(db: Database, key = STORAGE_KEY) {
  memory.set(key, db);
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    // 저장이 막힌 브라우저에서는 새로고침하면 처음 상태로 돌아갑니다.
  }
}

function createDatabase(): Database {
  const now = Date.now();
  const cases = seeds.map(
    ({ hoursLeft, comments: texts, newVerdict, ...seed }): MockCase => {
      // "둘 다 아니다"의 글은 투표할 때 쓴 의견이고, 나머지는 댓글입니다.
      const comments = texts.filter(([choice]) => choice !== "NEITHER");
      // 30분을 더해서 처음 열었을 때 "13시간 남음"처럼 보이게 합니다.
      const closesAt = now + (hoursLeft + 0.5) * HOUR;
      // 동점으로 끝난 예시는 최대 연장 시간을 모두 사용했습니다.
      const duration = hoursLeft < 0 && countVotes(seed) > 0 ? 72 : 36;
      return {
        status: "OPEN",
        result: null,
        decision: null,
        newVerdict: newVerdict ?? null,
        extended: false,
        isMine: false,
        myChoice: null,
        ...seed,
        votes: { ...seed.votes },
        closesAt,
        createdAt: closesAt - (seed.extended ? duration * HOUR : DAY),
        commentCount: seed.commentCount - (texts.length - comments.length),
        opinions: texts
          .filter(([choice]) => choice === "NEITHER")
          .map(([, , body]) => ({ choice: "NEITHER", body })),
        comments: comments.map(([choice, nickname, body], index) => ({
          id: seed.id * 100 + index,
          parentId: null,
          isAuthor: choice === null && nickname === seed.authorNickname,
          nickname,
          choice,
          body,
          createdAt: new Date(
            Math.min(now, closesAt) - (index + 1) * HOUR,
          ).toISOString(),
        })),
      };
    },
  );
  return {
    createdAt: now,
    isLoggedIn: false,
    cases,
    draft: null,
    today: null,
    nextId: 10_000,
  };
}
