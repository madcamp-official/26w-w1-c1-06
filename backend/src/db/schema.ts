// DB 테이블을 정의하는 파일입니다. 여기를 고친 뒤 아래 두 명령을 실행하면 실제 테이블이 바뀝니다.
//   npm run db:generate -- --name 바꾼_내용  (바뀐 내용을 SQL 파일로 만들기)
//   npm run db:migrate                       (그 SQL을 DB에 적용하기)
import { type SQL, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';

// 정해진 값만 들어갈 수 있는 열의 종류
export const caseCategory = pgEnum('case_category', [
  'LOVE',
  'FRIEND',
  'WORK',
  'FAMILY',
]);
export const draftStatus = pgEnum('draft_status', ['NEED_MORE', 'READY']);
// OPEN: 재판 중 / CLOSED: 판결 완료 / DEFERRED: 판결 불가
export const caseStatus = pgEnum('case_status', ['OPEN', 'CLOSED', 'DEFERRED']);
export const voteChoice = pgEnum('vote_choice', ['A', 'B', 'NEITHER']);

// 여러 테이블에서 똑같이 쓰는 열
const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const time = (name: string) =>
  timestamp(name, { withTimezone: true }).notNull().defaultNow();

// 로그인 계정과 별명
export const users = pgTable('users', {
  id: id(),
  googleSub: text('google_sub').notNull().unique(),
  nickname: varchar({ length: 20 }).notNull(),
  createdAt: time('created_at'),
});

// 사용자를 가리키는 열. 계정이 지워지면 함께 지워집니다.
const userId = (name: string) =>
  integer(name)
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

// 재판을 열기 전 고민. 계정당 하나이고, 재판이 열리면 지웁니다.
export const caseDrafts = pgTable(
  'case_drafts',
  {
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
  },
  (t) => [
    check(
      'draft_ready_has_options',
      sql`${t.status} = 'NEED_MORE' OR (${t.optionA} IS NOT NULL AND ${t.optionB} IS NOT NULL)`,
    ),
  ],
);

// 공개된 고민. 여기에 있으면 누구나 볼 수 있습니다.
export const cases = pgTable(
  'cases',
  {
    id: id(),
    authorId: userId('author_id'),
    category: caseCategory().notNull(),
    title: varchar({ length: 40 }).notNull(),
    body: varchar({ length: 1400 }).notNull(),
    optionA: varchar('option_a', { length: 40 }).notNull(),
    optionB: varchar('option_b', { length: 40 }).notNull(),
    verdictA: text('verdict_a').notNull(), // A를 편드는 한책임의 판결문
    verdictB: text('verdict_b').notNull(), // B를 편드는 유사정의 판결문
    status: caseStatus().notNull().default('OPEN'),
    result: voteChoice(), // 1위 선택지. CLOSED일 때만 값이 있습니다.
    decision: varchar({ length: 40 }), // 화면에 보이는 최종 결정. CLOSED일 때만 값이 있습니다.
    votesA: integer('votes_a').notNull().default(0),
    votesB: integer('votes_b').notNull().default(0),
    votesNeither: integer('votes_neither').notNull().default(0),
    // 세 득표수의 합. DB가 계산하므로 직접 넣지 않습니다.
    voteCount: integer('vote_count')
      .notNull()
      .generatedAlwaysAs(
        (): SQL =>
          sql`${cases.votesA} + ${cases.votesB} + ${cases.votesNeither}`,
      ),
    // 단독 1위가 없어서 한 번이라도 연장했으면 true
    extended: boolean().notNull().default(false),
    closesAt: timestamp('closes_at', { withTimezone: true })
      .notNull()
      .default(sql`now() + interval '24 hours'`),
    // 오늘의 고민으로 뽑힌 날짜(한국 시간). unique라서 하루에 하나만 뽑힙니다.
    featuredOn: date('featured_on').unique(),
    createdAt: time('created_at'),
  },
  (t) => [
    index('cases_status_votes_idx').on(t.status, t.voteCount.desc()),
    index('cases_author_idx').on(t.authorId),
    check(
      'case_result_only_closed',
      sql`(${t.status} = 'CLOSED') = (${t.result} IS NOT NULL)`,
    ),
    check(
      'case_decision_only_closed',
      sql`(${t.status} = 'CLOSED') = (${t.decision} IS NOT NULL)`,
    ),
  ],
);

// 고민을 가리키는 열. 고민이 지워지면 함께 지워집니다.
const caseId = () =>
  integer('case_id')
    .notNull()
    .references(() => cases.id, { onDelete: 'cascade' });

// 투표. 고민당 한 번이고, 의견은 "둘 다 아니다"에만 꼭 있어야 합니다.
export const votes = pgTable(
  'votes',
  {
    id: id(),
    caseId: caseId(),
    userId: userId('user_id'),
    choice: voteChoice().notNull(),
    opinion: varchar({ length: 300 }),
    createdAt: time('created_at'),
  },
  (t) => [
    unique('votes_case_user_key').on(t.caseId, t.userId),
    index('votes_user_idx').on(t.userId),
    check(
      'vote_neither_has_opinion',
      sql`${t.choice} <> 'NEITHER' OR ${t.opinion} IS NOT NULL`,
    ),
  ],
);

// 댓글과 답글
export const comments = pgTable(
  'comments',
  {
    id: id(),
    caseId: caseId(),
    userId: userId('user_id'),
    // 답글이면 원댓글의 번호, 댓글이면 null. 원댓글이 지워지면 함께 지워집니다.
    parentId: integer('parent_id').references((): AnyPgColumn => comments.id, {
      onDelete: 'cascade',
    }),
    body: varchar({ length: 300 }).notNull(),
    createdAt: time('created_at'),
  },
  (t) => [index('comments_case_idx').on(t.caseId)],
);
