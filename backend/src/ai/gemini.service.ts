import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { ApiError } from '../common/api-error.js';

// Google이 글의 내용을 이유로 답을 거절했을 때의 오류 코드
const blockedCodes = [
  'safety',
  'prohibited_content',
  'blocklist',
  'content_blocked',
];

export class AiBlockedError extends Error {}

// Gemini를 부르는 일만 맡습니다. 무엇을 물어볼지는 ai.service.ts에 있습니다.
@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(private readonly config: ConfigService) {}

  // 답을 JSON으로 받습니다. 내용이 차단되면 AiBlockedError, 그 밖의 실패는 AI_UNAVAILABLE입니다.
  async generateJson(
    system: string,
    input: object,
    schema: object,
  ): Promise<Record<string, unknown>> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('backend/.env에 GEMINI_API_KEY를 넣어 주세요.');
      throw new ApiError('AI_UNAVAILABLE');
    }

    const call = async () => {
      const response = await new GoogleGenAI({ apiKey }).interactions.create(
        {
          model: this.config.get<string>(
            'GEMINI_MODEL',
            'gemini-3.5-flash-lite',
          ),
          system_instruction: system,
          input: JSON.stringify(input),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false, // Google 쪽에 대화를 저장하지 않습니다.
        },
        { timeout: 15_000, maxRetries: 0 },
      );
      return JSON.parse(response.output_text ?? '') as Record<string, unknown>;
    };

    try {
      return await call().catch(async (error: unknown) => {
        // Google 서버가 잠깐 바쁠 때가 있어 한 번만 다시 부릅니다.
        if ((readError(error).status ?? 0) < 500) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        return call();
      });
    } catch (error) {
      const { status, code } = readError(error);
      if (code && blockedCodes.includes(code)) throw new AiBlockedError();
      // 오류 메시지에는 사연이 섞일 수 있어 종류만 남깁니다.
      this.logger.error(
        `Gemini 호출 실패: ${error instanceof Error ? error.name : 'Error'} ${status ?? ''} ${code ?? ''}`,
      );
      throw new ApiError('AI_UNAVAILABLE');
    }
  }
}

// Gemini 오류의 본문은 { error: { code, message } } 모양입니다.
function readError(error: unknown): { status?: number; code?: string } {
  const { status, error: body } = error as {
    status?: number;
    error?: { error?: { code?: string } };
  };
  return { status, code: body?.error?.code };
}
