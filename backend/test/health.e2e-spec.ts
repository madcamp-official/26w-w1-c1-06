import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// 실제 DB가 켜져 있어야 통과합니다.
describe('GET /health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('서버와 DB가 모두 ok', () =>
    request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ server: 'ok', database: 'ok' }));
});
