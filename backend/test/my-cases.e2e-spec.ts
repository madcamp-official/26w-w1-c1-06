import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { like } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { DbService } from '../src/db/db.service.js';
import { cases, users, votes } from '../src/db/schema.js';

type User = { id: number; cookie: string };

// 실제 DB가 켜져 있어야 통과합니다.
describe('내 활동 (e2e)', () => {
  let app: INestApplication<App>;
  let db: DbService['db'];
  let me: User;
  let other: User;

  const deleteTestUsers = () =>
    db.delete(users).where(like(users.googleSub, 'e2e-my-cases-%'));

  async function createUser(name: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({ googleSub: `e2e-my-cases-${name}`, nickname: '익명의 수달' })
      .returning();
    const token = app.get(JwtService).sign({ userId: user.id });
    return { id: user.id, cookie: `session=${token}` };
  }

  async function createCase(
    authorId: number,
    values: Partial<typeof cases.$inferInsert> = {},
  ): Promise<number> {
    const [created] = await db
      .insert(cases)
      .values({
        authorId,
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

  const closed = { status: 'CLOSED', result: 'A', decision: '말한다' } as const;

  // 진행 중과 끝난 고민을 섞어서 만들고, 보여야 하는 순서대로 번호를 돌려줍니다.
  async function createMixedCases(authorId: number) {
    const closedMany = await createCase(authorId, { ...closed, votesA: 9 });
    const openFew = await createCase(authorId, { votesA: 1 });
    const deferred = await createCase(authorId, {
      status: 'DEFERRED',
      votesA: 10,
      votesB: 10,
    });
    const openMany = await createCase(authorId, { votesB: 5 });
    const openFewRecent = await createCase(authorId, { votesNeither: 1 });
    return [openMany, openFewRecent, openFew, deferred, closedMany];
  }

  const get = (path: string, cookie = me.cookie) =>
    request(app.getHttpServer()).get(`/api/me/${path}`).set('Cookie', cookie);

  const getIds = (body: { items: { id: number }[] }) =>
    body.items.map(({ id }) => id);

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
    me = await createUser('me');
    other = await createUser('other');
  });

  afterAll(async () => {
    await deleteTestUsers();
    await app.close();
  });

  it('내가 쓴 고민만, 재판 중인 것부터 투표수 순으로 보낸다', async () => {
    const ids = await createMixedCases(me.id);
    await createCase(other.id);

    const res = await get('cases').expect(200);
    expect(getIds(res.body)).toEqual(ids);
    expect(res.body.items[0]).toEqual({
      id: ids[0],
      category: 'FRIEND',
      title: '친구가 늦어요',
      body: '매번 30분씩 늦어요.',
      status: 'OPEN',
      extended: false,
      voteCount: 5,
      commentCount: 0,
      closesAt: expect.any(String),
      isMine: true,
      voted: false,
      votes: null,
      decision: null,
    });
    expect(res.body.items.at(-1)).toMatchObject({
      status: 'CLOSED',
      votes: { a: 9, b: 0, neither: 0 },
      decision: '말한다',
    });
  });

  it('내가 투표한 고민만, 재판 중인 것부터 투표수 순으로 보낸다', async () => {
    const ids = await createMixedCases(other.id);
    const voter = await createUser('voter');
    const notMine = await createCase(other.id); // 다른 사람만 투표한 고민
    await db.insert(votes).values([
      ...ids.map((caseId) => ({
        caseId,
        userId: me.id,
        choice: 'A' as const,
      })),
      { caseId: ids[0], userId: voter.id, choice: 'B' },
      { caseId: notMine, userId: voter.id, choice: 'B' },
    ]);

    const res = await get('votes').expect(200);
    expect(getIds(res.body)).toEqual(ids);
    expect(res.body.items[0]).toMatchObject({
      isMine: false,
      voted: true,
      votes: null,
    });
  });

  it('한 번에 모두 보낸다', async () => {
    for (let i = 0; i < 12; i++) await createCase(me.id);
    const res = await get('cases').expect(200);
    expect(res.body.items).toHaveLength(12);
  });

  it.each(['cases', 'votes'])('활동이 없으면 빈 목록: %s', async (path) => {
    const res = await get(path).expect(200);
    expect(res.body).toEqual({ items: [] });
  });

  it.each(['cases', 'votes'])('로그인해야 볼 수 있다: %s', async (path) => {
    const res = await get(path, '').expect(401);
    expect(res.body.code).toBe('LOGIN_REQUIRED');
  });
});
