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

  it('둘 다 비웠을 때만 한 번 되묻고, 하나라도 썼으면 반려하지 않는다', async () => {
    generateJson.mockResolvedValue({ outcome: 'NEED_MORE', reason: 'NONE' });
    const cannotSplit = { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' };

    await expect(service.review(concern, false)).resolves.toEqual({
      outcome: 'NEED_MORE',
    });
    await expect(service.review(concern, true)).resolves.toEqual(cannotSplit);
    await expect(
      service.review({ ...concern, optionB: '내가 쓴 B' }, false),
    ).rejects.toThrow(ApiError);
  });

  describe('선택지를 둘 다 직접 썼으면', () => {
    const written = { ...concern, optionA: '사과한다', optionB: '미안해한다' };

    it.each([
      { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' },
      { outcome: 'NEED_MORE', reason: 'NONE' },
    ])('AI가 나누지 못했다고 해도 통과시킨다: $outcome', async (answer) => {
      generateJson.mockResolvedValue(answer);
      await expect(service.review(written, false)).resolves.toEqual({
        outcome: 'READY',
        optionA: '사과한다',
        optionB: '미안해한다',
      });
      await expect(service.reviewOptions(written)).resolves.toBeNull();
    });

    it.each([
      { outcome: 'REJECTED', reason: 'PROHIBITED' },
      { outcome: 'REJECTED', reason: 'PERSONAL_INFO' },
      { outcome: 'CRISIS' },
    ])('다른 이유로는 전처럼 막는다: %j', async (stopped) => {
      generateJson.mockResolvedValue({ reason: 'NONE', ...stopped });
      await expect(service.review(written, false)).resolves.toEqual(stopped);
      await expect(service.reviewOptions(written)).resolves.toEqual(stopped);
    });

    it('글자까지 똑같으면 AI에 보내지 않고 반려한다', async () => {
      const same = { ...written, optionB: written.optionA };
      const cannotSplit = { outcome: 'REJECTED', reason: 'CANNOT_SPLIT' };
      await expect(service.review(same, false)).resolves.toEqual(cannotSplit);
      await expect(service.reviewOptions(same)).resolves.toEqual(cannotSplit);
      expect(generateJson).not.toHaveBeenCalled();
    });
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

  describe('새 판결', () => {
    const written = { ...concern, optionA: '말한다', optionB: '넘어간다' };

    it('연락처가 있는 의견은 빼고 보낸다', async () => {
      generateJson.mockResolvedValue({ decision: ' 함께 정한다 ' });
      await expect(
        service.writeDecision(written, ['같이 정해요', '010-1234-5678로 연락']),
      ).resolves.toBe('함께 정한다');
      expect(generateJson.mock.calls[0][1]).toMatchObject({
        opinions: ['같이 정해요'],
      });
    });

    it('보낼 의견이 없으면 AI를 부르지 않는다', async () => {
      await expect(
        service.writeDecision(written, ['010-1234-5678']),
      ).resolves.toBeNull();
      expect(generateJson).not.toHaveBeenCalled();
    });

    it.each([{}, { decision: ' ' }, { decision: '가'.repeat(41) }])(
      '쓸 수 없는 답은 null로 본다: %j',
      async (answer) => {
        generateJson.mockResolvedValue(answer);
        await expect(
          service.writeDecision(written, ['같이 정해요']),
        ).resolves.toBeNull();
      },
    );
  });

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
