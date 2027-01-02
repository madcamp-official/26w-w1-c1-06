import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { setupSwagger } from '../src/common/swagger.js';

type Operation = {
  summary?: string;
  tags?: string[];
  responses: Record<string, { description: string; content?: unknown }>;
};

describe('API 문서 (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    setupSwagger(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('/api/docs에서 화면이 열린다', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs').expect(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('모든 API에 제목, 분류, 응답 설명이 있다', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    const paths = res.body.paths as Record<string, Record<string, Operation>>;
    const operations = Object.entries(paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, operation]) => ({
        name: `${method} ${path}`,
        ...operation,
      })),
    );
    expect(operations.length).toBeGreaterThan(0);

    for (const { name, summary, tags, responses } of operations) {
      expect(name).toMatch(/ \/api\//);
      expect(summary, name).toBeTruthy();
      expect(tags, name).toHaveLength(1);
      // 200과 201은 응답 모양까지 적어야 합니다.
      for (const status of ['200', '201']) {
        if (responses[status]) {
          expect(responses[status].content, name).toBeDefined();
        }
      }
    }
  });
});
