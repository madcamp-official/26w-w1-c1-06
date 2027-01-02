import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/api-error.js';
import { AiBlockedError, GeminiService } from './gemini.service.js';

// Google 대신 가짜 서버를 켜서, 오류가 왔을 때 어떻게 하는지 확인합니다.
describe('GeminiService', () => {
  let server: Server;
  let replies: [status: number, code: string][];
  let callCount: number;
  const service = new GeminiService(
    new ConfigService({ GEMINI_API_KEY: 'test' }),
  );
  const call = () => service.generateJson('지시', {}, { type: 'object' });

  beforeAll(async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    server = createServer((_req, res) => {
      callCount += 1;
      const [status, code] = replies.shift() ?? [500, 'internal'];
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code, message: '가짜 오류' } }));
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    vi.stubEnv('GOOGLE_GEMINI_BASE_URL', `http://127.0.0.1:${port}`);
  });

  beforeEach(() => {
    callCount = 0;
  });

  afterAll(() => {
    vi.unstubAllEnvs();
    server.close();
  });

  it('내용이 차단되면 AiBlockedError', async () => {
    replies = [[400, 'prohibited_content']];
    await expect(call()).rejects.toThrow(AiBlockedError);
    expect(callCount).toBe(1);
  });

  it('호출 한도를 넘으면 다시 부르지 않는다', async () => {
    replies = [[429, 'resource_exhausted']];
    await expect(call()).rejects.toThrow(ApiError);
    expect(callCount).toBe(1);
  });

  it('Google 서버 오류면 한 번만 다시 부른다', async () => {
    replies = [
      [503, 'service_unavailable'],
      [503, 'service_unavailable'],
    ];
    await expect(call()).rejects.toThrow(ApiError);
    expect(callCount).toBe(2);
  });
});
