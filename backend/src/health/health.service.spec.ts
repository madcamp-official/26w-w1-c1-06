import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DbService } from '../db/db.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  const db = { execute: vi.fn() };
  let service: HealthService;

  beforeEach(async () => {
    // 일부러 낸 오류가 테스트 출력에 섞이지 않게 합니다.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const module = await Test.createTestingModule({
      providers: [HealthService, { provide: DbService, useValue: { db } }],
    }).compile();
    service = module.get(HealthService);
  });

  it('DB에 연결되면 ok를 돌려준다', async () => {
    db.execute.mockResolvedValue([]);
    await expect(service.check()).resolves.toEqual({
      server: 'ok',
      database: 'ok',
    });
  });

  it('DB에 연결되지 않으면 503 오류를 낸다', async () => {
    db.execute.mockRejectedValue(new Error('연결 실패'));
    await expect(service.check()).rejects.toThrow(ServiceUnavailableException);
  });
});
