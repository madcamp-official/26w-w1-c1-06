import { ApiError } from '../common/api-error.js';
import { AiService } from './ai.service.js';
import { AiBlockedError, type GeminiService } from './gemini.service.js';

const concern = {
  category: 'FRIEND' as const,
  title: '제목',
  body: '내용',
  optionA: null,
  optionB: null,
};
const ready = {
  outcome: 'READY',
  reason: 'NONE',
  optionA: 'AI가 쓴 A',
  optionB: 'AI가 쓴 B',
};

// AI가 무엇을 답하든 우리 규칙을 지키는지 확인합니다.
describe('AiService', () => {
  const generateJson = vi.fn();
  const service = new AiService({ generateJson } as unknown as GeminiService);

  beforeEach(() => {
    generateJson.mockReset();
  });

  it('직접 쓴 선택지는 AI가 바꿔도 원문을 쓴다', async () => {
    generateJson.mockResolvedValue(ready);
    await expect(
      service.review({ ...concern, optionA: '내가 쓴 A' }, false),
    ).resolves.toEqual({
      outcome: 'READY',
      optionA: '내가 쓴 A',
      optionB: 'AI가 쓴 B',
    });
  });

  it('되묻기는 선택지를 둘 다 비운 첫 검사에서만 한다', async () => {
    generateJson.mockResolvedValue({ outcome: 'NEED_MORE', reason: 'NONE' });
    const cannotSplit = { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' };

    await expect(service.review(concern, false)).resolves.toEqual({
      outcome: 'NEED_MORE',
    });
    await expect(service.review(concern, true)).resolves.toEqual(cannotSplit);
    await expect(
      service.review({ ...concern, optionB: '내가 쓴 B' }, false),
    ).resolves.toEqual(cannotSplit);
  });

  it.each(['010-1234-5678', 'me@example.com', '000101-3123456'])(
    '%s가 있으면 AI에 보내지 않고 반려한다',
    async (text) => {
      await expect(
        service.review({ ...concern, body: `연락처는 ${text}예요` }, false),
      ).resolves.toEqual({ outcome: 'REJECTED', reason: 'PERSONAL_INFO' });
      expect(generateJson).not.toHaveBeenCalled();
    },
  );

  it('Google이 내용을 차단하면 접수 불가로 본다', async () => {
    generateJson.mockRejectedValue(new AiBlockedError());
    await expect(service.review(concern, false)).resolves.toEqual({
      outcome: 'REJECTED',
      reason: 'PROHIBITED',
    });
  });

  it.each([
    {},
    { outcome: 'MAYBE' },
    { outcome: 'REJECTED', reason: 'NONE' },
    { ...ready, optionA: '' },
    { ...ready, optionB: '가'.repeat(41) },
  ])('규칙에 맞지 않는 답 %j는 실패로 처리한다', async (answer) => {
    generateJson.mockResolvedValue(answer);
    await expect(service.review(concern, false)).rejects.toThrow(ApiError);
  });
});
