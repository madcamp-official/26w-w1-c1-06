# DB 스키마

PostgreSQL 17과 Drizzle ORM 기준. 시간은 모두 `timestamptz`로 저장한다.

## 1. 테이블 관계

```mermaid
erDiagram
    users ||--o| case_drafts : "작성 중"
    users ||--o{ cases : "올림"
    users ||--o{ votes : "투표"
    users ||--o{ comments : "작성"
    cases ||--o{ votes : "받음"
    cases ||--o{ comments : "달림"
    comments |o--o{ comments : "답글"

    users {
        int id PK
        text google_sub UK
        varchar nickname
    }
    case_drafts {
        int id PK
        int author_id FK,UK
        draft_status status
        varchar option_a
        varchar option_b
    }
    cases {
        int id PK
        int author_id FK
        case_category category
        case_status status
        vote_choice result
        text verdict_a
        text verdict_b
        varchar decision
        timestamptz closes_at
        date featured_on UK
    }
    votes {
        int id PK
        int case_id FK
        int user_id FK
        vote_choice choice
        varchar opinion
    }
    comments {
        int id PK
        int case_id FK
        int user_id FK
        int parent_id FK
        varchar body
    }
```

| 테이블 | 역할 |
|---|---|
| `users` | 로그인 계정과 별명 |
| `case_drafts` | 재판을 열기 전 고민. 계정당 하나이고, 재판이 열리면 지운다 |
| `cases` | 공개된 고민과 재판관 판결문 2편. 여기에 있으면 누구나 볼 수 있다 |
| `votes` | 투표와 그때 적은 의견. 의견은 마감 후 판결에만 쓴다 |
| `comments` | 댓글과 답글 |

재판관 2명은 바뀌지 않으므로 테이블 대신 코드 상수로 둔다. `verdict_a`는 한책임, `verdict_b`는 유사정의 글이다. 나중에 재심을 만들어 판결문이 여러 벌 필요해지면 그때 테이블로 나눈다.

## 2. 값 종류

| 타입 | 값 |
|---|---|
| `case_category` | `LOVE` 연애, `FRIEND` 친구, `WORK` 일(팀플), `FAMILY` 가족 |
| `draft_status` | `NEED_MORE` 되묻는 중, `READY` 선택지 확인 중 |
| `case_status` | `OPEN` 재판 중, `CLOSED` 판결 완료, `DEFERRED` 판결 불가 |
| `vote_choice` | `A`, `B`, `NEITHER` 둘 다 아니다 |

## 3. 테이블 상세

### users

| 필드 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | integer | PK | |
| google_sub | text | UNIQUE, NOT NULL | 구글 계정 식별값 |
| nickname | varchar(20) | NOT NULL | 첫 로그인 때 `익명의 + 동물`로 자동 배정. 겹칠 수 있음 |
| created_at | timestamptz | NOT NULL | |

### case_drafts

| 필드 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | integer | PK | |
| author_id | integer | FK, UNIQUE | 계정당 하나 |
| category | case_category | NOT NULL | |
| title | varchar(40) | NOT NULL | |
| body | varchar(1400) | NOT NULL | 고민 내용 1000자 + 줄바꿈 + 되묻기 답변 300자 |
| option_a, option_b | varchar(40) | | 되묻는 중에는 NULL일 수 있음 |
| option_a_by_ai, option_b_by_ai | boolean | NOT NULL | AI가 제안했으면 true |
| status | draft_status | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

AI 검사에서 거절되거나 위험으로 분류된 글은 저장하지 않고, 이미 저장된 것이 있으면 지운다. `NEED_MORE` 상태에서 답변이 오면 두 번째 검사이므로, 되묻기 횟수를 따로 저장하지 않아도 된다.

### cases

| 필드 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | integer | PK | |
| author_id | integer | FK | |
| category | case_category | NOT NULL | |
| title | varchar(40) | NOT NULL | |
| body | varchar(1400) | NOT NULL | 되묻기 답변까지 포함 |
| option_a, option_b | varchar(40) | NOT NULL | |
| verdict_a, verdict_b | text | NOT NULL | AI가 쓴 판결문. A는 한책임, B는 유사정 |
| status | case_status | NOT NULL | 기본값 `OPEN` |
| result | vote_choice | | 1위 선택지. `CLOSED`일 때만 값이 있음 |
| decision | varchar(40) | | 화면에 보이는 최종 결정. `CLOSED`일 때만 값이 있음 |
| votes_a, votes_b, votes_neither | integer | NOT NULL | 기본값 0 |
| vote_count | integer | 자동 계산 | 세 값의 합. 정렬과 참여 인원에 사용 |
| extended | boolean | NOT NULL | 단독 1위가 없어서 한 번이라도 연장했으면 true |
| closes_at | timestamptz | NOT NULL | 공개 시각 + 24시간. 연장하면 연장한 시각 + 12시간이고, 공개 시각 + 72시간을 넘지 않는다 |
| featured_on | date | UNIQUE | 오늘의 고민으로 뽑힌 날짜(한국 시간). 뽑힌 적 없으면 NULL. UNIQUE라서 하루에 하나만 뽑힌다 |
| created_at | timestamptz | NOT NULL | 공개 시각 |

`decision`은 마감할 때 이긴 선택지나 "둘 다 아니다"로 채운다. "둘 다 아니다"면 AI가 만든 새 판결로 바꿔 쓰고, AI가 실패하면 그대로 남는다.

판결 불가의 이유는 따로 저장하지 않는다. `vote_count`가 0이면 배심원이 없었던 것이고, 아니면 끝까지 동점이었던 것이다.

### votes

| 필드 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | integer | PK | |
| case_id, user_id | integer | FK, 둘을 묶어 UNIQUE | 고민당 한 번 |
| choice | vote_choice | NOT NULL | |
| opinion | varchar(300) | `NEITHER`면 필수 | `A`와 `B`는 적지 않았으면 NULL |
| created_at | timestamptz | NOT NULL | |

`opinion`은 댓글이 아니므로 댓글 목록과 댓글 수에 넣지 않는다. 마감 후 이긴 편의 최근 의견 2개만 보여 준다.

### comments

| 필드 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | integer | PK | |
| case_id, user_id | integer | FK | |
| parent_id | integer | FK | 답글이면 원댓글의 번호, 댓글이면 NULL. 같은 고민의 원댓글인지는 API가 확인한다 |
| body | varchar(300) | NOT NULL | |
| created_at | timestamptz | NOT NULL | |

## 4. Drizzle 스키마

`backend/src/db/schema.ts`에 둔다. 테이블을 바꿀 때는 이 파일만 고치고, SQL은 Drizzle이 만든다.

```ts
import { type SQL, sql } from 'drizzle-orm';
import {
  type AnyPgColumn, boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, unique, varchar,
} from 'drizzle-orm/pg-core';

export const caseCategory = pgEnum('case_category', ['LOVE', 'FRIEND', 'WORK', 'FAMILY']);
export const draftStatus = pgEnum('draft_status', ['NEED_MORE', 'READY']);
export const caseStatus = pgEnum('case_status', ['OPEN', 'CLOSED', 'DEFERRED']);
export const voteChoice = pgEnum('vote_choice', ['A', 'B', 'NEITHER']);

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const time = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: id(),
  googleSub: text('google_sub').notNull().unique(),
  nickname: varchar({ length: 20 }).notNull(),
  createdAt: time('created_at'),
});

const userId = (name: string) =>
  integer(name).notNull().references(() => users.id, { onDelete: 'cascade' });

export const caseDrafts = pgTable('case_drafts', {
  id: id(),
  authorId: userId('author_id').unique(),
  category: caseCategory().notNull(),
  title: varchar({ length: 40 }).notNull(),
  body: varchar({ length: 1400 }).notNull(),
  optionA: varchar('option_a', { length: 40 }),
  optionB: varchar('option_b', { length: 40 }),
  optionAByAi: boolean('option_a_by_ai').notNull().default(false),
  optionBByAi: boolean('option_b_by_ai').notNull().default(false),
  status: draftStatus().notNull(),
  updatedAt: time('updated_at'),
}, (t) => [
  check('draft_ready_has_options',
    sql`${t.status} = 'NEED_MORE' OR (${t.optionA} IS NOT NULL AND ${t.optionB} IS NOT NULL)`),
]);

export const cases = pgTable('cases', {
  id: id(),
  authorId: userId('author_id'),
  category: caseCategory().notNull(),
  title: varchar({ length: 40 }).notNull(),
  body: varchar({ length: 1400 }).notNull(),
  optionA: varchar('option_a', { length: 40 }).notNull(),
  optionB: varchar('option_b', { length: 40 }).notNull(),
  verdictA: text('verdict_a').notNull(),
  verdictB: text('verdict_b').notNull(),
  status: caseStatus().notNull().default('OPEN'),
  result: voteChoice(),
  decision: varchar({ length: 40 }),
  votesA: integer('votes_a').notNull().default(0),
  votesB: integer('votes_b').notNull().default(0),
  votesNeither: integer('votes_neither').notNull().default(0),
  voteCount: integer('vote_count').notNull()
    .generatedAlwaysAs((): SQL => sql`${cases.votesA} + ${cases.votesB} + ${cases.votesNeither}`),
  extended: boolean().notNull().default(false),
  closesAt: timestamp('closes_at', { withTimezone: true }).notNull()
    .default(sql`now() + interval '24 hours'`),
  featuredOn: date('featured_on').unique(),
  createdAt: time('created_at'),
}, (t) => [
  index('cases_status_votes_idx').on(t.status, t.voteCount.desc()),
  index('cases_author_idx').on(t.authorId),
  check('case_result_only_closed', sql`(${t.status} = 'CLOSED') = (${t.result} IS NOT NULL)`),
  check('case_decision_only_closed', sql`(${t.status} = 'CLOSED') = (${t.decision} IS NOT NULL)`),
]);

const caseId = () =>
  integer('case_id').notNull().references(() => cases.id, { onDelete: 'cascade' });

export const votes = pgTable('votes', {
  id: id(),
  caseId: caseId(),
  userId: userId('user_id'),
  choice: voteChoice().notNull(),
  opinion: varchar({ length: 300 }),
  createdAt: time('created_at'),
}, (t) => [
  unique('votes_case_user_key').on(t.caseId, t.userId),
  index('votes_user_idx').on(t.userId),
  check('vote_neither_has_opinion', sql`${t.choice} <> 'NEITHER' OR ${t.opinion} IS NOT NULL`),
]);

export const comments = pgTable('comments', {
  id: id(),
  caseId: caseId(),
  userId: userId('user_id'),
  parentId: integer('parent_id').references((): AnyPgColumn => comments.id, { onDelete: 'cascade' }),
  body: varchar({ length: 300 }).notNull(),
  createdAt: time('created_at'),
}, (t) => [index('comments_case_idx').on(t.caseId)]);
```

| `backend`에서 실행 | 하는 일 |
|---|---|
| `npm run db:generate` (`drizzle-kit generate`) | 바뀐 내용을 `backend/drizzle`에 SQL 파일로 만든다. 이 폴더도 커밋한다 |
| `npm run db:migrate` (`drizzle-kit migrate`) | 아직 적용하지 않은 SQL을 DB에 적용한다. 팀원이 테이블을 바꿨으면 `git pull` 뒤에 실행한다 |
| `npm run db:studio` (`drizzle-kit studio`) | DB 내용을 화면으로 본다 |

`drizzle-kit push`는 SQL 파일을 남기지 않아 팀원과 배포 서버의 DB가 달라질 수 있으므로 쓰지 않는다.

## 5. 틀리기 쉬운 쿼리

아래 코드의 `db`는 서비스에서 주입받은 `this.dbService.db`이다.

### 투표

한 트랜잭션에서 득표수를 먼저 올리고 투표를 저장한다. 조건에 맞는 행이 없으면 마감됐거나 자기 고민이다. 이미 투표했다면 UNIQUE 제약 때문에 저장되지 않으므로, 오류를 던져 올린 득표수까지 함께 취소한다.

```ts
const column = { A: 'votesA', B: 'votesB', NEITHER: 'votesNeither' } as const;

await db.transaction(async (tx) => {
  const key = column[choice];
  const updated = await tx
    .update(cases)
    .set({ [key]: sql`${cases[key]} + 1` })
    .where(and(
      eq(cases.id, caseId),
      eq(cases.status, 'OPEN'),
      gt(cases.closesAt, sql`now()`),
      ne(cases.authorId, userId),
    ))
    .returning({ id: cases.id });
  if (updated.length === 0) throw new Error('NOT_VOTABLE'); // 없음, 마감, 자기 고민을 구분해 응답한다

  const saved = await tx
    .insert(votes)
    .values({ caseId, userId, choice, opinion }) // A와 B는 opinion이 null일 수 있다
    .onConflictDoNothing({ target: [votes.caseId, votes.userId] })
    .returning({ id: votes.id });
  if (saved.length === 0) throw new Error('ALREADY_VOTED');
});
```

실제 코드는 `backend/src/votes/votes.service.ts`에 있다.

### 마감 처리

Nest 스케줄러가 1분마다 실행한다. 단독 1위가 없는 고민을 먼저 연장하고, 연장할 수 없는 고민을 한 번에 확정한다. 돌아온 고민 중 `result`가 `NEITHER`인 것만 AI로 새 판결을 만들어 `decision`을 바꾼다. AI가 실패해도 결과는 그대로다.

- 0표면 한 번만, 동점이면 공개하고 72시간이 될 때까지 연장한다. 그래서 0표는 36시간, 동점은 72시간쯤에 판결 불가로 끝난다.
- 연장은 원래 마감 시각이 아니라 처리하는 시각부터 12시간이다. 서버가 꺼져 있었어도 투표할 시간이 남는다. 다만 공개하고 72시간을 넘기지 않는다.
- 두 문장이 같은 조건(`can_extend`)을 쓴다. 두 문장 사이에 시간이 다 된 고민이 연장 없이 끝나는 일을 막는다.

실제 코드는 `backend/src/cases/closing.service.ts`에 있고, 아래 두 문장을 순서대로 실행한다. 읽기 쉽게 되풀이되는 조건은 이름으로 적었다.

```sql
-- has_winner: 단독 1위가 있다
--   (votes_a > votes_b AND votes_a > votes_neither)
--   OR (votes_b > votes_a AND votes_b > votes_neither)
--   OR (votes_neither > votes_a AND votes_neither > votes_b)
-- can_extend: 더 연장할 수 있다
--   NOT has_winner AND created_at + interval '72 hours' > now()
--   AND (vote_count > 0 OR NOT extended)

-- 1. 연장할 수 있으면 12시간 연장
UPDATE cases SET
  extended = true,
  closes_at = LEAST(now() + interval '12 hours', created_at + interval '72 hours')
WHERE status = 'OPEN' AND closes_at <= now() AND can_extend;

-- 2. 단독 1위면 판결 완료, 아니면 판결 불가
UPDATE cases SET
  result = (CASE
    WHEN votes_a > votes_b AND votes_a > votes_neither THEN 'A'
    WHEN votes_b > votes_a AND votes_b > votes_neither THEN 'B'
    WHEN votes_neither > votes_a AND votes_neither > votes_b THEN 'NEITHER'
  END)::vote_choice,
  decision = CASE
    WHEN votes_a > votes_b AND votes_a > votes_neither THEN option_a
    WHEN votes_b > votes_a AND votes_b > votes_neither THEN option_b
    WHEN votes_neither > votes_a AND votes_neither > votes_b THEN '둘 다 아니다'
  END,
  status = (CASE WHEN has_winner THEN 'CLOSED' ELSE 'DEFERRED' END)::case_status
WHERE status = 'OPEN' AND closes_at <= now() AND NOT can_extend
RETURNING id, status, result;
```

### 오늘의 고민

마감 처리와 같은 스케줄러에서, 위의 두 문장 바로 다음(AI를 부르기 전)에 실행한다. 오늘 뽑힌 고민이 이미 있으면 아무 일도 하지 않으므로 1분마다 실행해도 하루에 한 번만 뽑힌다. 0시에 서버가 꺼져 있었거나 뽑힌 고민이 삭제됐어도 다음 실행 때 채워진다.

```sql
UPDATE cases SET featured_on = (now() AT TIME ZONE 'Asia/Seoul')::date
WHERE id = (
    SELECT id FROM cases
    WHERE status = 'OPEN' AND closes_at > now()
    ORDER BY vote_count DESC, created_at DESC
    LIMIT 1
  )
  AND NOT EXISTS (
    SELECT 1 FROM cases WHERE featured_on = (now() AT TIME ZONE 'Asia/Seoul')::date
  );
```

읽을 때는 아래 TOP 10 코드에서 조건만 바꾼다. 마감된 뒤에도 보여 주므로 `status`는 확인하지 않는다.

```ts
const isToday = eq(cases.featuredOn, sql`(now() AT TIME ZONE 'Asia/Seoul')::date`);
```

### TOP 10과 고민 목록

TOP 10은 열 때마다 계산한다. 투표수가 같으면 댓글이 많은 순서, 그것도 같으면 남은 시간이 적은 순서이다. 고민 목록은 여기에 카테고리와 페이지를 더하고, 상태와 정렬만 아래처럼 바꾼다.

| 상태 | 조건 | 투표수 순 | 최신순 |
|---|---|---|---|
| 진행 중 | `status = 'OPEN'` | `vote_count DESC, created_at DESC` | `created_at DESC` |
| 끝난 사건 | `status <> 'OPEN'` | `vote_count DESC, closes_at DESC` | `closes_at DESC` |

```ts
const commentCount = db.$count(comments, eq(comments.caseId, cases.id));
const rows = await db
  .select({
    ...getTableColumns(cases),
    commentCount,
  })
  .from(cases)
  .where(eq(cases.status, 'OPEN'))
  .orderBy(desc(cases.voteCount), desc(commentCount), asc(cases.closesAt), desc(cases.id))
  .limit(10);
```

댓글 수는 꼭 `db.$count`로 센다. `` sql`(SELECT count(*) ...)` ``로 직접 쓰면 Drizzle이 열 앞의 테이블 이름을 빼서, 오류 없이 틀린 수가 나온다.

### 댓글

```ts
const list = await db
  .select({
    id: comments.id,
    parentId: comments.parentId, // 답글이 아니면 null
    nickname: users.nickname,
    isAuthor: sql<boolean>`${comments.userId} = ${cases.authorId}`,
    choice: votes.choice, // 투표하지 않았으면 null
    body: comments.body,
    createdAt: comments.createdAt,
  })
  .from(comments)
  .innerJoin(users, eq(users.id, comments.userId))
  .innerJoin(cases, eq(cases.id, comments.caseId))
  .leftJoin(votes, and(eq(votes.caseId, comments.caseId), eq(votes.userId, comments.userId)))
  .where(eq(comments.caseId, caseId))
  .orderBy(asc(comments.createdAt), asc(comments.id));
```
