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

type User = { id: number; cookie: string };

// 실제 DB가 켜져 있어야 통과합니다.
describe('댓글 (e2e)', () => {
  let app: INestApplication<App>;
  let db: DbService['db'];
  let author: User;
  let juror: User; // 투표한 사람
  let visitor: User; // 로그인했지만 투표하지 않은 사람
  let caseId: number;

  const deleteTestUsers = () =>
    db.delete(users).where(like(users.googleSub, 'e2e-comments-%'));

  async function createUser(name: string, nickname: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({ googleSub: `e2e-comments-${name}`, nickname })
      .returning();
    const token = app.get(JwtService).sign({ userId: user.id });
    return { id: user.id, cookie: `session=${token}` };
  }

  const closeCase = () =>
    db
      .update(cases)
      .set({ status: 'CLOSED', result: 'A', decision: '말한다' })
      .where(eq(cases.id, caseId));

  const getComments = (cookie = '', id: number | string = caseId) =>
    request(app.getHttpServer())
      .get(`/api/cases/${id}/comments`)
      .set('Cookie', cookie);

  const write = (cookie: string, body: unknown, id: number | string = caseId) =>
    request(app.getHttpServer())
      .post(`/api/cases/${id}/comments`)
      .set('Cookie', cookie)
      .send({ body });

  const reply = (cookie: string, parentId: unknown, id = caseId) =>
    request(app.getHttpServer())
      .post(`/api/cases/${id}/comments`)
      .set('Cookie', cookie)
      .send({ body: '답글', parentId });

  const createOtherCase = async () => {
    const [other] = await db
      .insert(cases)
      .values({
        authorId: juror.id,
        category: 'WORK',
        title: '다른 고민',
        body: '내용',
        optionA: 'A',
        optionB: 'B',
        verdictA: 'A',
        verdictB: 'B',
      })
      .returning({ id: cases.id });
    return other;
  };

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
    author = await createUser('author', '익명의 고라니');
    juror = await createUser('juror', '익명의 수달');
    visitor = await createUser('visitor', '익명의 펭귄');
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
      })
      .returning({ id: cases.id });
    caseId = created.id;
    await db
      .insert(votes)
      .values({ caseId, userId: juror.id, choice: 'B', opinion: '의견' });
  });

  afterAll(async () => {
    await deleteTestUsers();
    await app.close();
  });

  it('투표한 사람과 글쓴이는 마감 전에도 쓰고, 오래된 순으로 본다', async () => {
    const first = await write(juror.cookie, ' 이유를 물어봤나요? ').expect(201);
    expect(first.body).toEqual({
      id: expect.any(Number),
      parentId: null,
      nickname: '익명의 수달',
      isAuthor: false,
      choice: 'B',
      body: '이유를 물어봤나요?',
      createdAt: expect.any(String),
    });
    const second = await write(author.cookie, '아직이요').expect(201);
    expect(second.body).toMatchObject({
      nickname: '익명의 고라니',
      isAuthor: true,
      choice: null,
      body: '아직이요',
    });

    // 투표할 때 적은 의견은 댓글에 나오지 않습니다.
    const items = [first.body, second.body];
    for (const { cookie } of [juror, author]) {
      const res = await getComments(cookie).expect(200);
      expect(res.body).toEqual({ items });
    }
    const detail = await request(app.getHttpServer()).get(
      `/api/cases/${caseId}`,
    );
    expect(detail.body.commentCount).toBe(2);
  });

  it('마감 전에는 투표하지 않은 사람이 보거나 쓸 수 없다', async () => {
    for (const res of [
      await getComments(visitor.cookie),
      await write(visitor.cookie, '궁금해요'),
    ]) {
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('RESULT_HIDDEN');
    }
    expect(await db.$count(comments, eq(comments.caseId, caseId))).toBe(0);
  });

  it('마감 후에는 로그인한 누구나 보고 쓴다', async () => {
    await closeCase();
    const res = await write(visitor.cookie, '잘 해결됐나요?').expect(201);
    expect(res.body).toMatchObject({ isAuthor: false, choice: null });
    const list = await getComments(visitor.cookie).expect(200);
    expect(list.body).toEqual({ items: [res.body] });
  });

  it('로그인하지 않으면 마감 후에도 보거나 쓸 수 없다', async () => {
    await closeCase();
    for (const res of [await getComments(), await write('', '안녕하세요')]) {
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('LOGIN_REQUIRED');
    }
  });

  it('다른 고민의 댓글과 투표는 섞이지 않는다', async () => {
    const other = await createOtherCase();
    await write(juror.cookie, '이 고민의 댓글').expect(201);
    await write(juror.cookie, '다른 고민의 댓글', other.id).expect(201);

    const res = await getComments(juror.cookie, other.id).expect(200);
    expect(res.body.items).toMatchObject([
      { body: '다른 고민의 댓글', isAuthor: true, choice: null },
    ]);
  });

  it('댓글에 답글을 달면 parentId로 원댓글을 알려 주고, 댓글 수에 넣는다', async () => {
    const root = await write(juror.cookie, '원댓글').expect(201);
    const next = await write(juror.cookie, '다음 댓글').expect(201);
    const answer = await reply(author.cookie, root.body.id).expect(201);
    expect(answer.body).toMatchObject({
      parentId: root.body.id,
      isAuthor: true,
      body: '답글',
    });

    const list = await getComments(juror.cookie).expect(200);
    expect(list.body).toEqual({ items: [root.body, next.body, answer.body] });
    const detail = await request(app.getHttpServer()).get(
      `/api/cases/${caseId}`,
    );
    expect(detail.body.commentCount).toBe(3);
  });

  it('parentId가 null이면 댓글로 저장한다', async () => {
    const res = await reply(juror.cookie, null).expect(201);
    expect(res.body.parentId).toBeNull();
  });

  it('없는 댓글, 답글, 다른 고민의 댓글에는 답글을 달 수 없다', async () => {
    const other = await createOtherCase();
    const root = await write(juror.cookie, '원댓글').expect(201);
    const answer = await reply(juror.cookie, root.body.id).expect(201);
    const foreign = await write(juror.cookie, '댓글', other.id).expect(201);
    for (const id of [2147483647, answer.body.id, foreign.body.id]) {
      const res = await reply(juror.cookie, id).expect(404);
      expect(res.body.code).toBe('NOT_FOUND');
    }
    expect(await db.$count(comments, eq(comments.caseId, caseId))).toBe(2);
  });

  it.each([0, -1, 1.5, 2147483648, '1', 'abc', true])(
    '잘못된 parentId는 VALIDATION_ERROR: %s',
    async (parentId) => {
      const res = await reply(juror.cookie, parentId).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    },
  );

  it('답글이 달린 댓글이 있어도 고민을 지울 수 있다', async () => {
    const root = await write(juror.cookie, '원댓글').expect(201);
    await reply(author.cookie, root.body.id).expect(201);
    await db.delete(cases).where(eq(cases.id, caseId));
    expect(await db.$count(comments, eq(comments.caseId, caseId))).toBe(0);
  });

  it.each([undefined, null, 1, '', '  ', '가'.repeat(301)])(
    '잘못된 댓글은 VALIDATION_ERROR (%#)',
    async (body) => {
      const res = await write(juror.cookie, body).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    },
  );

  it('300자까지, 줄바꿈도 그대로 저장한다', async () => {
    const body = `첫 줄\n${'가'.repeat(296)}`;
    const res = await write(juror.cookie, body).expect(201);
    expect(res.body.body).toBe(body);
  });

  it.each(['abc', '2147483647'])('없는 고민은 NOT_FOUND: %s', async (id) => {
    for (const res of [
      await getComments(juror.cookie, id),
      await write(juror.cookie, '안녕하세요', id),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NOT_FOUND');
    }
  });
});
