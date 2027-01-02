import { HttpException } from '@nestjs/common';

// API가 돌려주는 오류입니다. 코드와 문구의 기준은 docs/api-spec.md 1장입니다.
export const apiErrors = {
  VALIDATION_ERROR: [400, '입력한 내용을 확인해 주세요.'],
  LOGIN_REQUIRED: [401, '로그인이 필요해요.'],
  OWN_CASE: [403, '내 고민에는 투표할 수 없어요.'],
  NOT_AUTHOR: [403, '내 고민만 삭제할 수 있어요.'],
  RESULT_HIDDEN: [403, '투표하면 볼 수 있어요.'],
  NOT_FOUND: [404, '찾을 수 없어요.'],
  DRAFT_STATUS: [409, '지금 단계에서는 할 수 없어요.'],
  ALREADY_VOTED: [409, '이미 투표한 고민이에요.'],
  VOTING_CLOSED: [409, '투표가 마감됐어요.'],
  AI_UNAVAILABLE: [503, '잠시 후 다시 시도해 주세요.'],
} as const;

export type ErrorCode = keyof typeof apiErrors;

// 사용 예: throw new ApiError('NOT_FOUND');
export class ApiError extends HttpException {
  constructor(code: ErrorCode, message: string = apiErrors[code][1]) {
    super({ code, message }, apiErrors[code][0]);
  }
}
