import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { GoogleService } from '../src/auth/google.service.js';
import { DbService } from '../src/db/db.service.js';
import { users } from '../src/db/schema.js';

const googleSub = 'e2e-test-user';

// 구글 대신 가짜 응답을 씁니다. 실제 DB가 켜져 있어야 통과합니다.
describe('로그인 (e2e)', () => {
  let app: INestApplication<App>;
  const google = {
    getLoginUrl: (state: string) => `https://google.test/?state=${state}`,
    getGoogleSub: vi.fn(),
  };
  const deleteTestUser = () =>
    app.get(DbService).db.delete(users).where(eq(users.googleSub, googleSub));

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GoogleService)
      .useValue(google)
      .compile();
    app = module.createNestApplication({ logger: false });
    setupApp(app);
    await app.init();
    await deleteTestUser();
  });

  beforeEach(() => {
    google.getGoogleSub.mockReset().mockResolvedValue(googleSub);
  });

  afterAll(async () => {
    await deleteTestUser();
    await app.close();
  });

  // 구글 로그인 화면으로 나갔다가 돌아오는 것까지 흉내 냅니다.
  async function login(browser: ReturnType<typeof request.agent>) {
    const start = await browser.get('/api/auth/google').expect(302);
    const state = new URL(start.headers.location).searchParams.get('state');
    return browser.get(`/api/auth/google/callback?code=abc&state=${state}`);
  }

  it('로그인 전에는 user가 null이다', () =>
    request(app.getHttpServer())
      .get('/api/me')
      .expect(200)
      .expect({ user: null }));

  it('로그인하면 별명이 생기고, 다시 로그인해도 그대로이며, 로그아웃하면 사라진다', async () => {
    const browser = request.agent(app.getHttpServer());
    const finish = await login(browser);
    expect(finish.status).toBe(302);
    expect(finish.headers.location).toBe(process.env.FRONTEND_URL);
    expect(String(finish.headers['set-cookie'])).toMatch(
      /session=[^;]+;.*HttpOnly; SameSite=Lax/,
    );

    const first = await browser.get('/api/me').expect(200);
    expect(first.body.user.nickname).toMatch(/^익명의 .+/);

    await login(browser);
    const second = await browser.get('/api/me').expect(200);
    expect(second.body).toEqual(first.body);

    await browser.post('/api/auth/logout').expect(204);
    await browser.get('/api/me').expect({ user: null });
  });

  it('다른 곳에서 시작한 로그인은 받지 않는다', async () => {
    const browser = request.agent(app.getHttpServer());
    await browser.get('/api/auth/google');
    await browser
      .get('/api/auth/google/callback?code=abc&state=fake')
      .expect(302);
    expect(google.getGoogleSub).not.toHaveBeenCalled();
    await browser.get('/api/me').expect({ user: null });
  });

  it('구글에서 취소하거나 실패하면 로그인하지 않은 채로 돌아온다', async () => {
    const browser = request.agent(app.getHttpServer());
    await browser
      .get('/api/auth/google/callback?error=access_denied')
      .expect(302);
    google.getGoogleSub.mockRejectedValue(new Error('실패'));
    expect((await login(browser)).status).toBe(302);
    await browser.get('/api/me').expect({ user: null });
  });

  it('위조한 쿠키는 받지 않는다', () =>
    request(app.getHttpServer())
      .get('/api/me')
      .set('Cookie', 'session=fake')
      .expect({ user: null }));
});
