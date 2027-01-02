import { INestApplicationContext } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { eq, like } from 'drizzle-orm';
import { GeminiService } from '../src/ai/gemini.service.js';
import { AppModule } from '../src/app.module.js';
import { CasesService } from '../src/cases/cases.service.js';
import { ClosingService } from '../src/cases/closing.service.js';
import { koreanToday } from '../src/cases/korean-today.js';
import { ApiError } from '../src/common/api-error.js';
import { DbService } from '../src/db/db.service.js';
import { cases, users, votes } from '../src/db/schema.js';

const HOUR = 60 * 60 * 1000;

// Gemini 대신 가짜 응답을 씁니다. 실제 DB가 켜져 있어야 통과합니다.
describe('마감 처리와 오늘의 고민 (e2e)', () => {
  let app: INestApplicationContext & TestingModule;
  let db: DbService['db'];
  let closing: ClosingService;
  let userId: number;
  const gemini = { generateJson: vi.fn() };

  const deleteTestUsers = () =>
    db.delete(users).where(like(users.googleSub, 'e2e-closing-%'));

  // 방금 시간이 다 된 고민을 만듭니다.
  async function createCase(
    values: Partial<typeof cases.$inferInsert> = {},
  ): Promise<number> {
    const [created] = await db
      .insert(cases)
      .values({
        authorId: userId,
        category: 'FRIEND',
        title: '친구가 늦어요',
        body: '매번 30분씩 늦어요.',
        optionA: '말한다',
        optionB: '넘어간다',
        verdictA: '한책임의 글',
        verdictB: '유사정의 글',
        closesAt: new Date(Date.now() - 1000),
        ...values,
      })
      .returning({ id: cases.id });
    return created.id;
  }

  async function find(id: number) {
    const [found] = await db.select().from(cases).where(eq(cases.id, id));
    return found;
  }

  beforeAll(async () => {
    app = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GeminiService)
      .useValue(gemini)
      .compile();
    await app.init();
    db = app.get(DbService).db;
    closing = app.get(ClosingService);
  });

  beforeEach(async () => {
    gemini.generateJson.mockReset().mockResolvedValue({});
    await deleteTestUsers();
    const [user] = await db
      .insert(users)
      .values({ googleSub: 'e2e-closing-author', nickname: '익명의 수달' })
      .returning();
    userId = user.id;
  });

  afterAll(async () => {
    await deleteTestUsers();
    await app.close();
  });

  it.each([
    [{ votesA: 1 }, 'CLOSED', 'A', '말한다'],
    [{ votesA: 1, votesB: 3, votesNeither: 2 }, 'CLOSED', 'B', '넘어간다'],
  ])('득표 %j이면 %s, 1위는 %s', async (count, status, result, decision) => {
    const id = await createCase(count);
    await closing.run();
    expect(await find(id)).toMatchObject({ status, result, decision });
  });

  const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR);
  // 마감까지 남은 시간이 1분 안쪽의 오차로 맞는지 확인합니다.
  const expectHoursLeft = (closesAt: Date, hours: number) =>
    expect(
      Math.abs(closesAt.getTime() - Date.now() - hours * HOUR),
    ).toBeLessThan(HOUR / 60);

  const ties = [
    { votesA: 2, votesB: 2, votesNeither: 1 },
    { votesB: 2, votesNeither: 2 },
    { votesA: 1, votesB: 1, votesNeither: 1 },
  ];
  const noVerdict = { status: 'DEFERRED', result: null, decision: null };

  it.each(ties)('동점 %j이면 12시간 연장한다', async (count) => {
    const id = await createCase({ ...count, createdAt: hoursAgo(24) });
    await closing.run();
    const extended = await find(id);
    expect(extended).toMatchObject({ status: 'OPEN', extended: true });
    expectHoursLeft(extended.closesAt, 12);
  });

  it.each(ties)('동점 %j인 채로 72시간이 지나면 판결 불가', async (count) => {
    const id = await createCase({
      ...count,
      extended: true,
      createdAt: hoursAgo(72),
    });
    await closing.run();
    expect(await find(id)).toMatchObject(noVerdict);
  });

  it('이미 연장한 동점도 다시 연장하지만 72시간을 넘기지 않는다', async () => {
    const tie = { votesA: 1, votesB: 1, extended: true };
    const second = await createCase({ ...tie, createdAt: hoursAgo(36) });
    const last = await createCase({ ...tie, createdAt: hoursAgo(65) });
    await closing.run();
    expectHoursLeft((await find(second)).closesAt, 12);
    expectHoursLeft((await find(last)).closesAt, 7);
  });

  it('연장한 시간이 끝났을 때 단독 1위가 있으면 판결한다', async () => {
    const id = await createCase({
      votesA: 2,
      votesB: 1,
      extended: true,
      createdAt: hoursAgo(36),
    });
    await closing.run();
    expect(await find(id)).toMatchObject({ status: 'CLOSED', result: 'A' });
  });

  it('한 표도 없으면 12시간을 한 번만 연장하고, 그래도 없으면 판결 불가', async () => {
    const id = await createCase({ createdAt: hoursAgo(24) });
    await closing.run();
    const extended = await find(id);
    expect(extended).toMatchObject({ status: 'OPEN', extended: true });
    expectHoursLeft(extended.closesAt, 12);

    await db
      .update(cases)
      .set({ closesAt: new Date(Date.now() - 1000) })
      .where(eq(cases.id, id));
    await closing.run();
    expect(await find(id)).toMatchObject(noVerdict);
  });

  it('시간이 남았거나 이미 끝난 재판은 바꾸지 않는다', async () => {
    const open = await createCase({
      votesA: 1,
      closesAt: new Date(Date.now() + HOUR),
    });
    const closed = await createCase({
      votesA: 1,
      status: 'CLOSED',
      result: 'B',
      decision: '예전 결정',
    });
    // 오늘의 고민으로 뽑힐 수는 있으므로 뽑힌 날짜는 비교하지 않습니다.
    const findBoth = async () =>
      [await find(open), await find(closed)].map((found) => ({
        ...found,
        featuredOn: null,
      }));
    const before = await findBoth();
    await closing.run();
    expect(await findBoth()).toEqual(before);
  });

  describe('"둘 다 아니다"가 이기면', () => {
    async function createNeitherCase() {
      const id = await createCase({ votesA: 1, votesNeither: 2 });
      for (const [choice, opinion] of [
        ['NEITHER', '같이 시간을 정해요'],
        ['NEITHER', '모임 장소를 바꿔요'],
        ['A', 'A를 고른 의견'],
      ] as const) {
        const [juror] = await db
          .insert(users)
          .values({
            googleSub: `e2e-closing-${id}-${opinion}`,
            nickname: '배심원',
          })
          .returning();
        await db
          .insert(votes)
          .values({ caseId: id, userId: juror.id, choice, opinion });
      }
      return id;
    }

    it('그 의견만 모아 AI가 쓴 새 판결로 바꾼다', async () => {
      gemini.generateJson.mockResolvedValue({ decision: '함께 시간을 정한다' });
      const id = await createNeitherCase();
      await closing.run();
      expect(await find(id)).toMatchObject({
        status: 'CLOSED',
        result: 'NEITHER',
        decision: '함께 시간을 정한다',
      });
      expect(gemini.generateJson).toHaveBeenCalledOnce();
      expect(gemini.generateJson.mock.calls[0][1]).toEqual({
        category: '친구',
        title: '친구가 늦어요',
        body: '매번 30분씩 늦어요.',
        optionA: '말한다',
        optionB: '넘어간다',
        opinions: ['모임 장소를 바꿔요', '같이 시간을 정해요'],
      });
    });

    it('AI가 실패해도 재판은 끝나고, 다음 재판도 처리한다', async () => {
      gemini.generateJson
        .mockRejectedValueOnce(new ApiError('AI_UNAVAILABLE'))
        .mockResolvedValueOnce({ decision: '새 판결' });
      const ids = [await createNeitherCase(), await createNeitherCase()];
      await closing.run();
      const found = await Promise.all(ids.map(find));
      expect(found.map(({ status }) => status)).toEqual(['CLOSED', 'CLOSED']);
      expect(new Set(found.map(({ decision }) => decision))).toEqual(
        new Set(['둘 다 아니다', '새 판결']),
      );
    });
  });

  describe('오늘의 고민', () => {
    // DB에 이미 있는 고민보다 표가 많아야 1위가 됩니다.
    const MANY = 1_000_000;
    const closesAt = new Date(Date.now() + 10 * HOUR);
    const isToday = eq(cases.featuredOn, koreanToday);
    let original: { id: number }[];

    const getToday = async () =>
      (await app.get(CasesService).getToday(null)).item;

    // DB에 있던 오늘의 고민은 잠시 비웠다가 되돌립니다.
    beforeEach(async () => {
      original = await db
        .update(cases)
        .set({ featuredOn: null })
        .where(isToday)
        .returning({ id: cases.id });
    });

    afterEach(async () => {
      await db.update(cases).set({ featuredOn: null }).where(isToday);
      for (const { id } of original) {
        await db
          .update(cases)
          .set({ featuredOn: koreanToday })
          .where(eq(cases.id, id));
      }
    });

    it('재판 중인 고민 중 투표수 1위를 뽑고, 순위가 바뀌거나 마감돼도 그대로 둔다', async () => {
      await createCase({ closesAt, votesA: MANY });
      const id = await createCase({ closesAt, votesA: MANY + 1 });
      await createCase({
        votesA: MANY + 9,
        status: 'CLOSED',
        result: 'A',
        decision: '말한다',
      });
      await createCase({ votesA: MANY + 9 }); // 지금 마감되는 고민
      expect(await getToday()).toBeNull();

      await closing.run();
      expect(await getToday()).toMatchObject({ id, status: 'OPEN' });

      await createCase({ closesAt, votesA: MANY + 5 });
      await closing.run();
      expect(await getToday()).toMatchObject({ id });

      await db
        .update(cases)
        .set({ closesAt: new Date(Date.now() - 1000) })
        .where(eq(cases.id, id));
      await closing.run();
      expect(await getToday()).toMatchObject({
        id,
        status: 'CLOSED',
        decision: '말한다',
      });
    });

    it('뽑힌 고민이 삭제되면 새로 뽑는다', async () => {
      const second = await createCase({ closesAt, votesA: MANY });
      const first = await createCase({ closesAt, votesA: MANY + 1 });
      await closing.run();
      expect(await getToday()).toMatchObject({ id: first });

      await app.get(CasesService).delete(userId, first);
      expect(await getToday()).toBeNull();
      await closing.run();
      expect(await getToday()).toMatchObject({ id: second });
    });

    it('날짜가 바뀌면 새로 뽑고, 예전에 뽑힌 고민도 다시 뽑을 수 있다', async () => {
      const id = await createCase({
        closesAt,
        votesA: MANY,
        featuredOn: '2000-01-01',
      });
      expect(await getToday()).toBeNull();
      await closing.run();
      expect(await getToday()).toMatchObject({ id });
    });
  });

  it('동시에 두 번 실행해도 AI는 한 번만 부른다', async () => {
    gemini.generateJson.mockResolvedValue({ decision: '새 판결' });
    const id = await createCase({ votesNeither: 1 });
    await db
      .insert(votes)
      .values({ caseId: id, userId, choice: 'NEITHER', opinion: '의견' });
    await Promise.all([closing.run(), closing.run()]);
    expect(await find(id)).toMatchObject({ decision: '새 판결' });
    expect(gemini.generateJson).toHaveBeenCalledOnce();
  });
});
