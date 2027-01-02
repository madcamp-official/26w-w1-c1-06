import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { eq, like } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { DbService } from '../src/db/db.service.js';
import { cases, comments, users, votes } from '../src/db/schema.js';

type NewCase = typeof cases.$inferInsert;
type Card = { id: number };

// DB에 이미 있는 고민과 섞여도 맨 앞에 오도록, 아주 많은 표와 먼 미래의 시간을 씁니다.
const MANY = 1_000_000;
const future = (day: number) => new Date(Date.UTC(2100, 0, day));

// 실제 DB가 켜져 있어야 통과합니다.
describe('고민 조회, 투표, 삭제 (e2e)', () => {
  let app: INestApplication<App>;
  let db: DbService['db'];
  let author: { id: number; cookie: string };
  let juror: { id: number; cookie: string };

  const deleteTestUsers = () =>
    db.delete(users).where(like(users.googleSub, 'e2e-cases-%'));

  async function createUser(name: string) {
    const [user] = await db
      .insert(users)
      .values({ googleSub: `e2e-cases-${name}`, nickname: '익명의 수달' })
      .returning();
    const token = app.get(JwtService).sign({ userId: user.id });
    return { id: user.id, cookie: `session=${token}` };
  }

  async function createCase(values: Partial<NewCase> = {}): Promise<number> {
    const [created] = await db
      .insert(cases)
      .values({
        authorId: author.id,
        category: 'FRIEND',
        title: '친구가 늦어요',
        body: '매번 30분씩 늦어요.',
        optionA: '말한다',
        optionB: '넘어간다',
        verdictA: '한책임의 글',
        verdictB: '유사정의 글',
        ...values,
      })
      .returning({ id: cases.id });
    return created.id;
  }

  const get = (path: string, cookie = '') =>
    request(app.getHttpServer()).get(`/api/cases${path}`).set('Cookie', cookie);

  const vote = (id: number | string, body: object, cookie = juror.cookie) =>
    request(app.getHttpServer())
      .post(`/api/cases/${id}/votes`)
      .set('Cookie', cookie)
      .send(body);

  const remove = (id: number | string, cookie = author.cookie) =>
    request(app.getHttpServer())
      .delete(`/api/cases/${id}`)
      .set('Cookie', cookie);

  const getIds = (body: { items: Card[] }) => body.items.map(({ id }) => id);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(DbService).db;
  });

  beforeEach(async () => {
    await deleteTestUsers();
    author = await createUser('author');
    juror = await createUser('juror');
  });

  afterAll(async () => {
    await deleteTestUsers();
    await app.close();
  });

  describe('목록', () => {
    it('처음에는 진행 중인 고민을 투표수 순으로, 같으면 최근에 공개한 순으로 보낸다', async () => {
      const few = await createCase({ votesA: MANY, createdAt: future(9) });
      const old = await createCase({ votesB: MANY + 1, createdAt: future(1) });
      const recent = await createCase({
        votesNeither: MANY + 1,
        createdAt: future(2),
      });
      const closed = await createCase({
        votesA: MANY + 9,
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
      });

      const res = await get('').expect(200);
      expect(getIds(res.body).slice(0, 3)).toEqual([recent, old, few]);
      expect(getIds(res.body)).not.toContain(closed);
    });

    it('끝난 사건을 최근에 끝난 순으로 보내고, 판결 불가도 넣는다', async () => {
      const first = await createCase({
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
        closesAt: future(1),
        createdAt: future(5),
      });
      const last = await createCase({
        status: 'DEFERRED',
        closesAt: future(2),
        createdAt: future(4),
      });
      const open = await createCase({ closesAt: future(3) });

      const res = await get('?status=closed&sort=latest').expect(200);
      expect(getIds(res.body).slice(0, 2)).toEqual([last, first]);
      expect(getIds(res.body)).not.toContain(open);
    });

    it('카테고리로 거르고 9개씩 나눠 보낸다', async () => {
      const ids: number[] = [];
      for (let day = 1; day <= 11; day++) {
        ids.unshift(
          await createCase({ category: 'WORK', createdAt: future(day) }),
        );
      }
      const other = await createCase({ createdAt: future(20) });

      const query = '?category=WORK&sort=latest';
      const page1 = await get(query).expect(200);
      expect(getIds(page1.body)).toEqual(ids.slice(0, 9));
      expect(page1.body.hasMore).toBe(true);

      const page2 = await get(`${query}&page=2`).expect(200);
      expect(getIds(page2.body).slice(0, 2)).toEqual(ids.slice(9));
      expect(getIds(page2.body)).not.toContain(other);

      const end = await get(`${query}&page=100000`).expect(200);
      expect(end.body).toEqual({ items: [], hasMore: false });
    });

    it('카드에 내 고민인지, 투표했는지 넣고, 진행 중인 득표율은 투표해도 넣지 않는다', async () => {
      const id = await createCase({ votesA: MANY, closesAt: future(1) });
      await vote(id, { choice: 'NEITHER', opinion: '같이 정해요' }).expect(201);
      await db
        .insert(comments)
        .values({ caseId: id, userId: juror.id, body: '댓글' });

      const findCard = async (cookie?: string) =>
        (await get('', cookie)).body.items.find((card: Card) => card.id === id);

      const card = {
        id,
        category: 'FRIEND',
        title: '친구가 늦어요',
        body: '매번 30분씩 늦어요.',
        status: 'OPEN',
        extended: false,
        voteCount: MANY + 1,
        commentCount: 1, // 투표할 때 적은 의견은 세지 않습니다.
        closesAt: '2100-01-01T00:00:00.000Z',
        isMine: false,
        voted: false,
        votes: null,
        decision: null,
      };
      expect(await findCard()).toEqual(card);
      expect(await findCard(author.cookie)).toEqual({ ...card, isMine: true });
      expect(await findCard(juror.cookie)).toEqual({ ...card, voted: true });
    });

    it('끝난 사건의 카드에는 득표와 최종 결정을 넣는다', async () => {
      const id = await createCase({
        votesA: MANY,
        votesB: 2,
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
      });
      const res = await get('?status=closed').expect(200);
      expect(res.body.items[0]).toMatchObject({
        id,
        votes: { a: MANY, b: 2, neither: 0 },
        decision: '말한다',
      });
    });

    it.each([
      '?status=all',
      '?sort=old',
      '?category=MONEY',
      '?page=0',
      '?page=1.5',
      '?page=abc',
    ])('잘못된 조건은 VALIDATION_ERROR: %s', async (query) => {
      const res = await get(query).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('홈', () => {
    it('오늘의 고민은 로그인하지 않아도 볼 수 있다', async () => {
      const res = await get('/today').expect(200);
      expect(res.body).toHaveProperty('item');
    });

    it('TOP 10은 재판 중인 고민을 투표수 순으로 10개 보낸다', async () => {
      const ids: number[] = [];
      for (let i = 1; i <= 9; i++) {
        ids.unshift(await createCase({ votesA: MANY + i }));
      }
      const last = await createCase({ votesB: MANY });
      const eleventh = await createCase({ votesB: MANY - 1 });
      const closed = await createCase({
        votesA: MANY + 99,
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
      });

      const res = await get('/top10', author.cookie).expect(200);
      expect(getIds(res.body)).toEqual([...ids, last]);
      expect(getIds(res.body)).not.toContain(eleventh);
      expect(getIds(res.body)).not.toContain(closed);
      expect(res.body.items[0]).toMatchObject({
        voteCount: MANY + 9,
        isMine: true,
        voted: false,
        votes: null,
      });

      // 로그인하지 않아도 볼 수 있습니다.
      const guest = await get('/top10').expect(200);
      expect(getIds(guest.body)).toEqual([...ids, last]);
      expect(guest.body.items[0].isMine).toBe(false);
    });

    it('TOP 10에서 투표수가 같으면 댓글이 많은 순으로, 그것도 같으면 남은 시간이 적은 순으로 보낸다', async () => {
      const late = await createCase({ votesA: MANY, closesAt: future(3) });
      const soon = await createCase({ votesB: MANY, closesAt: future(2) });
      // 나중에 만들었어도 남은 시간이 많으면 뒤로 갑니다.
      const latest = await createCase({ votesA: MANY, closesAt: future(4) });
      const commented = await createCase({ votesA: MANY, closesAt: future(5) });
      const mostVoted = await createCase({
        votesA: MANY + 1,
        closesAt: future(6),
      });
      const addComments = (caseId: number, count: number) =>
        db.insert(comments).values(
          Array.from({ length: count }, () => ({
            caseId,
            userId: juror.id,
            body: '댓글',
          })),
        );
      await addComments(commented, 2);
      await addComments(late, 1);
      await addComments(soon, 1);

      const res = await get('/top10').expect(200);
      expect(getIds(res.body).slice(0, 5)).toEqual([
        mostVoted,
        commented,
        soon,
        late,
        latest,
      ]);
    });
  });

  describe('상세', () => {
    it('로그인하지 않은 사람에게는 득표율을 보내지 않는다', async () => {
      const id = await createCase({
        votesA: 2,
        votesB: 1,
        createdAt: future(1),
        closesAt: future(2),
      });
      const res = await get(`/${id}`).expect(200);
      expect(res.body).toEqual({
        id,
        category: 'FRIEND',
        title: '친구가 늦어요',
        body: '매번 30분씩 늦어요.',
        optionA: '말한다',
        optionB: '넘어간다',
        verdictA: '한책임의 글',
        verdictB: '유사정의 글',
        authorNickname: '익명의 수달',
        status: 'OPEN',
        result: null,
        extended: false,
        voteCount: 3,
        commentCount: 0,
        createdAt: '2100-01-01T00:00:00.000Z',
        closesAt: '2100-01-02T00:00:00.000Z',
        votes: null,
        decision: null,
        opinions: [],
        viewer: {
          isAuthor: false,
          myChoice: null,
          canVote: false,
          canSeeResult: false,
        },
      });
    });

    it('글쓴이는 투표할 수 없지만, 마감 전에도 득표율을 볼 수 있다', async () => {
      const id = await createCase({ votesA: 2 });
      const res = await get(`/${id}`, author.cookie).expect(200);
      expect(res.body.votes).toEqual({ a: 2, b: 0, neither: 0 });
      expect(res.body.viewer).toEqual({
        isAuthor: true,
        myChoice: null,
        canVote: false,
        canSeeResult: true,
      });
    });

    it('끝난 사건은 로그인하지 않아도 결과를 볼 수 있다', async () => {
      const id = await createCase({
        votesB: 2,
        status: 'CLOSED',
        result: 'B',
        decision: '넘어간다',
      });
      const res = await get(`/${id}`).expect(200);
      expect(res.body).toMatchObject({
        result: 'B',
        decision: '넘어간다',
        opinions: [],
        votes: { a: 0, b: 2, neither: 0 },
        viewer: { canVote: false, canSeeResult: true },
      });
    });

    it('판결이 완료되면 이긴 편의 최근 의견을 2개까지 보낸다', async () => {
      const id = await createCase();
      const opinions = [
        ['A', '오래된 의견'],
        ['A', '두 번째 의견'],
        ['A', null],
        ['A', '최근 의견'],
        ['B', '진 편의 의견'],
      ] as const;
      for (const [i, [choice, opinion]] of opinions.entries()) {
        const { cookie } = await createUser(`juror-${i}`);
        const res = await vote(id, { choice, opinion }, cookie).expect(201);
        // 재판 중에는 투표한 사람에게도 보내지 않습니다.
        expect(res.body.opinions).toEqual([]);
      }
      expect((await get(`/${id}`, author.cookie)).body.opinions).toEqual([]);

      await db
        .update(cases)
        .set({ status: 'CLOSED', result: 'A', decision: '말한다' })
        .where(eq(cases.id, id));
      const res = await get(`/${id}`).expect(200);
      expect(res.body.opinions).toEqual(['최근 의견', '두 번째 의견']);
    });

    it.each(['0', 'abc', '99999999999', '2147483647'])(
      '없는 번호는 NOT_FOUND: %s',
      async (id) => {
        const res = await get(`/${id}`).expect(404);
        expect(res.body.code).toBe('NOT_FOUND');
      },
    );
  });

  describe('투표', () => {
    it('투표하면 득표율이 바로 열린다', async () => {
      const id = await createCase();
      const before = await get(`/${id}`, juror.cookie);
      expect(before.body.viewer.canVote).toBe(true);

      const res = await vote(id, { choice: 'A' }).expect(201);
      expect(res.body).toMatchObject({
        id,
        voteCount: 1,
        commentCount: 0,
        votes: { a: 1, b: 0, neither: 0 },
        viewer: { myChoice: 'A', canVote: false, canSeeResult: true },
      });
      expect((await get(`/${id}`, juror.cookie)).body).toEqual(res.body);
      // 투표하지 않은 사람에게는 여전히 보이지 않습니다.
      expect((await get(`/${id}`)).body.votes).toBeNull();
    });

    it.each(['A', 'B', 'NEITHER'])(
      '%s에 의견을 함께 저장한다',
      async (choice) => {
        const id = await createCase();
        const body = { choice, opinion: ' 한 달 뒤에 정해요 ' };
        const res = await vote(id, body).expect(201);
        expect(res.body).toMatchObject({ voteCount: 1, commentCount: 0 });
        const saved = await db.select().from(votes).where(eq(votes.caseId, id));
        expect(saved).toMatchObject([
          { userId: juror.id, choice, opinion: '한 달 뒤에 정해요' },
        ]);
      },
    );

    it.each([
      {},
      { choice: 'C' },
      { choice: 'NEITHER' },
      { choice: 'NEITHER', opinion: '  ' },
      { choice: 'NEITHER', opinion: '가'.repeat(301) },
      { choice: 'A', opinion: '가'.repeat(301) },
    ])('잘못된 투표는 VALIDATION_ERROR (%#)', async (body) => {
      const id = await createCase();
      const res = await vote(id, body).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect((await get(`/${id}`)).body.voteCount).toBe(0);
    });

    it('동시에 여러 번 눌러도 한 표만 들어간다', async () => {
      const id = await createCase();
      const results = await Promise.all(
        ['A', 'B', 'A', 'B'].map((choice) => vote(id, { choice })),
      );
      const failed = results.filter((res) => res.status !== 201);
      expect(failed.map((res) => res.body.code)).toEqual(
        Array(3).fill('ALREADY_VOTED'),
      );
      expect((await get(`/${id}`)).body.voteCount).toBe(1);
      expect(await db.$count(votes, eq(votes.caseId, id))).toBe(1);
    });

    it('여러 사람이 동시에 투표해도 표를 빠뜨리지 않는다', async () => {
      const id = await createCase();
      const jurors = await Promise.all(
        Array.from({ length: 15 }, (_, i) => createUser(`juror-${i}`)),
      );
      const results = await Promise.all(
        jurors.map(({ cookie }) => vote(id, { choice: 'B' }, cookie)),
      );
      expect(results.every((res) => res.status === 201)).toBe(true);
      expect((await get(`/${id}`)).body.voteCount).toBe(15);
    });

    it('로그인하지 않았거나, 내 고민이거나, 없는 고민이면 투표할 수 없다', async () => {
      const id = await createCase();
      for (const [res, status, code] of [
        [await vote(id, { choice: 'A' }, ''), 401, 'LOGIN_REQUIRED'],
        [await vote(id, { choice: 'A' }, author.cookie), 403, 'OWN_CASE'],
        [await vote('2147483647', { choice: 'A' }), 404, 'NOT_FOUND'],
      ] as const) {
        expect(res.status).toBe(status);
        expect(res.body.code).toBe(code);
      }
      expect((await get(`/${id}`)).body.voteCount).toBe(0);
    });

    it('시간이 지났거나 끝난 재판은 VOTING_CLOSED', async () => {
      const late = await createCase({
        closesAt: new Date(Date.now() - 1000),
        extended: true, // 마감 처리 테스트와 겹쳐도 다시 연장되지 않습니다.
      });
      const done = await createCase({ status: 'DEFERRED' });
      for (const id of [late, done]) {
        const res = await vote(id, { choice: 'A' }).expect(409);
        expect(res.body.code).toBe('VOTING_CLOSED');
      }
    });
  });

  describe('삭제', () => {
    it('내 고민을 지우면 투표와 댓글도 지워지고, 다른 고민은 그대로 남는다', async () => {
      const id = await createCase();
      const other = await createCase();
      for (const caseId of [id, other]) {
        await vote(caseId, { choice: 'A', opinion: '의견' }).expect(201);
        await db
          .insert(comments)
          .values({ caseId, userId: juror.id, body: '댓글' });
      }

      const res = await remove(id).expect(204);
      expect(res.text).toBe('');
      await get(`/${id}`).expect(404);
      expect(await db.$count(votes, eq(votes.caseId, id))).toBe(0);
      expect(await db.$count(comments, eq(comments.caseId, id))).toBe(0);
      expect((await get(`/${other}`).expect(200)).body).toMatchObject({
        voteCount: 1,
        commentCount: 1,
      });

      // 이미 지운 고민을 또 지우면 NOT_FOUND
      const again = await remove(id).expect(404);
      expect(again.body.code).toBe('NOT_FOUND');
    });

    it('끝난 고민도 지울 수 있다', async () => {
      const id = await createCase({
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
      });
      await remove(id).expect(204);
      await get(`/${id}`).expect(404);
    });

    it('로그인하지 않았거나, 남의 고민이거나, 없는 고민이면 지울 수 없다', async () => {
      const id = await createCase();
      for (const [res, status, code] of [
        [await remove(id, ''), 401, 'LOGIN_REQUIRED'],
        [await remove(id, juror.cookie), 403, 'NOT_AUTHOR'],
        [await remove('2147483647'), 404, 'NOT_FOUND'],
        [await remove('abc'), 404, 'NOT_FOUND'],
      ] as const) {
        expect(res.status).toBe(status);
        expect(res.body.code).toBe(code);
      }
      await get(`/${id}`).expect(200);
    });
  });
});
