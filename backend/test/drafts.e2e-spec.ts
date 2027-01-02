import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { eq, like } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { GeminiService } from '../src/ai/gemini.service.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { ApiError } from '../src/common/api-error.js';
import { DbService } from '../src/db/db.service.js';
import { caseDrafts, cases, users } from '../src/db/schema.js';

const ready = {
  outcome: 'READY',
  reason: 'NONE',
  optionA: '말한다',
  optionB: '넘어간다',
};
const needMore = { outcome: 'NEED_MORE', reason: 'NONE' };
const prohibited = { outcome: 'REJECTED', reason: 'PROHIBITED' };
const verdicts = { verdictA: '한책임의 글', verdictB: '유사정의 글' };
const input = {
  category: 'FRIEND',
  title: '친구가 늦어요',
  body: '매번 30분씩 늦어요.',
  optionA: null,
  optionB: null,
};

// Gemini 대신 가짜 응답을 씁니다. 실제 DB가 켜져 있어야 통과합니다.
describe('고민 접수 (e2e)', () => {
  let app: INestApplication<App>;
  let db: DbService['db'];
  let me: { id: number; cookie: string };
  let other: { id: number; cookie: string };
  const gemini = { generateJson: vi.fn() };

  const deleteTestUsers = () =>
    db.delete(users).where(like(users.googleSub, 'e2e-drafts-%'));

  async function createUser(name: string) {
    const [user] = await db
      .insert(users)
      .values({ googleSub: `e2e-drafts-${name}`, nickname: '익명의 수달' })
      .returning();
    const token = app.get(JwtService).sign({ userId: user.id });
    return { id: user.id, cookie: `session=${token}` };
  }

  const post = (path: string, body: object, user = me) =>
    request(app.getHttpServer())
      .post(`/api/drafts${path}`)
      .set('Cookie', user.cookie)
      .send(body);

  const myDrafts = () =>
    db.select().from(caseDrafts).where(eq(caseDrafts.authorId, me.id));
  const myCases = () =>
    db.select().from(cases).where(eq(cases.authorId, me.id));

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GeminiService)
      .useValue(gemini)
      .compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(DbService).db;
  });

  beforeEach(async () => {
    gemini.generateJson.mockReset();
    await deleteTestUsers();
    me = await createUser('me');
    other = await createUser('other');
  });

  afterAll(async () => {
    await deleteTestUsers();
    await app.close();
  });

  async function createReadyDraft(): Promise<number> {
    gemini.generateJson.mockResolvedValueOnce(ready);
    const res = await post('', input).expect(200);
    return res.body.draft.id;
  }

  it('로그인하지 않으면 LOGIN_REQUIRED', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/drafts')
      .send(input)
      .expect(401);
    expect(res.body.code).toBe('LOGIN_REQUIRED');
  });

  it.each([
    { ...input, category: 'MONEY' },
    { ...input, title: '   ' },
    { ...input, title: '가'.repeat(41) },
    { ...input, body: '가'.repeat(1001) },
    { ...input, optionA: 1 },
  ])('잘못된 입력은 VALIDATION_ERROR (%#)', async (body) => {
    const res = await post('', body).expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.message).toMatch(/주세요/);
    expect(gemini.generateJson).not.toHaveBeenCalled();
  });

  it('제출하고 재판을 열면 고민이 공개된다', async () => {
    gemini.generateJson.mockResolvedValueOnce(ready);
    const submitted = await post('', { ...input, optionA: ' 직접 쓴 A ' });
    expect(submitted.status).toBe(200);
    expect(submitted.body).toEqual({
      outcome: 'READY',
      draft: {
        id: expect.any(Number),
        category: 'FRIEND',
        title: input.title,
        body: input.body,
        optionA: '직접 쓴 A',
        optionB: '넘어간다',
        optionAByAi: false,
        optionBByAi: true,
      },
    });

    gemini.generateJson.mockResolvedValueOnce(verdicts);
    const opened = await post(`/${submitted.body.draft.id}/publish`, {
      optionA: '직접 쓴 A',
      optionB: '넘어간다',
    }).expect(201);

    const [created] = await myCases();
    expect(opened.body).toEqual({ caseId: created.id });
    expect(created).toMatchObject({
      status: 'OPEN',
      voteCount: 0,
      optionA: '직접 쓴 A',
      ...verdicts,
    });
    expect(await myDrafts()).toHaveLength(0);
    // 선택지를 고치지 않았으니 검사 1번, 판결문 1번만 부릅니다.
    expect(gemini.generateJson).toHaveBeenCalledTimes(2);
  });

  it('되묻기에 답하면 고민 뒤에 붙여 다시 검사한다', async () => {
    gemini.generateJson.mockResolvedValueOnce(needMore);
    const asked = await post('', input).expect(200);
    expect(asked.body).toEqual({
      outcome: 'NEED_MORE',
      draftId: expect.any(Number),
    });
    const { draftId } = asked.body;

    // 되묻는 중에는 재판을 열 수 없습니다.
    const early = await post(`/${draftId}/publish`, {
      optionA: '가',
      optionB: '나',
    }).expect(409);
    expect(early.body.code).toBe('DRAFT_STATUS');

    gemini.generateJson.mockResolvedValueOnce(ready);
    const answered = await post(`/${draftId}/answer`, {
      answer: '말할지 말지요',
    }).expect(200);
    expect(answered.body.draft).toMatchObject({
      id: draftId,
      body: '매번 30분씩 늦어요.\n말할지 말지요',
      optionAByAi: true,
      optionBByAi: true,
    });
    expect(gemini.generateJson.mock.lastCall?.[1]).toMatchObject({
      alreadyAsked: true,
    });

    const again = await post(`/${draftId}/answer`, { answer: '또' });
    expect(again.body.code).toBe('DRAFT_STATUS');
  });

  it('거절된 고민은 남기지 않고, 전에 작성하던 고민도 지운다', async () => {
    await createReadyDraft();
    gemini.generateJson.mockResolvedValueOnce(prohibited);
    await post('', input).expect(200, prohibited);
    expect(await myDrafts()).toHaveLength(0);
  });

  it('새로 제출하면 전에 작성하던 고민은 열 수 없다', async () => {
    const oldId = await createReadyDraft();
    const newId = await createReadyDraft();
    expect(newId).not.toBe(oldId);
    await post(`/${oldId}/publish`, { optionA: '가', optionB: '나' }).expect(
      404,
    );
    expect(await myDrafts()).toHaveLength(1);
  });

  it('동시에 두 번 제출해도 작성 중인 고민은 하나다', async () => {
    gemini.generateJson.mockResolvedValue(ready);
    const results = await Promise.all([post('', input), post('', input)]);
    expect(results.map((res) => res.status)).toEqual([200, 200]);
    expect(await myDrafts()).toHaveLength(1);
  });

  it('고친 선택지가 통과하지 못하면 재판을 열지 않는다', async () => {
    const id = await createReadyDraft();
    gemini.generateJson.mockResolvedValueOnce(prohibited);
    await post(`/${id}/publish`, {
      optionA: '고친 A',
      optionB: '넘어간다',
    }).expect(200, prohibited);
    expect(await myCases()).toHaveLength(0);
    expect(await myDrafts()).toHaveLength(0);
  });

  it('판결문에서 실패하면 고민이 남고, 다시 누를 때 검사는 반복하지 않는다', async () => {
    const id = await createReadyDraft();
    const options = { optionA: '고친 A', optionB: '넘어간다' };
    gemini.generateJson
      .mockResolvedValueOnce({ outcome: 'READY', reason: 'NONE' })
      .mockRejectedValueOnce(new ApiError('AI_UNAVAILABLE'));
    const failed = await post(`/${id}/publish`, options).expect(503);
    expect(failed.body.code).toBe('AI_UNAVAILABLE');
    expect(await myDrafts()).toMatchObject([
      { optionA: '고친 A', optionAByAi: false, optionBByAi: true },
    ]);

    gemini.generateJson.mockResolvedValueOnce(verdicts);
    await post(`/${id}/publish`, options).expect(201);
    expect(gemini.generateJson).toHaveBeenCalledTimes(4);
  });

  it('재판 열기를 동시에 두 번 눌러도 재판은 하나만 열린다', async () => {
    const id = await createReadyDraft();
    gemini.generateJson.mockResolvedValue(verdicts);
    const options = { optionA: '말한다', optionB: '넘어간다' };
    const results = await Promise.all([
      post(`/${id}/publish`, options),
      post(`/${id}/publish`, options),
    ]);
    expect(new Set(results.map((res) => res.status))).toEqual(
      new Set([201, 404]),
    );
    expect(await myCases()).toHaveLength(1);
  });

  it('남의 고민이나 없는 번호는 NOT_FOUND', async () => {
    const id = await createReadyDraft();
    const options = { optionA: '말한다', optionB: '넘어간다' };
    for (const res of [
      await post(`/${id}/publish`, options, other),
      await post('/99999999999/publish', options),
      await post('/abc/publish', options),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NOT_FOUND');
    }
    expect(await myDrafts()).toHaveLength(1);
  });
});
