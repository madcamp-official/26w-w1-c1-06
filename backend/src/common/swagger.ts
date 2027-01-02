// Swagger(API 문서 화면)의 설정입니다. 서버를 켜고 http://localhost:4000/api/docs 에서 봅니다.
import { applyDecorators, type INestApplication } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiProperty,
  ApiResponse,
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';
import { SESSION_COOKIE } from '../auth/session-cookie.js';
import { apiErrors, type ErrorCode } from './api-error.js';

const description = `
익명 고민 재판소의 API입니다. 시간은 모두 UTC입니다.

**로그인이 필요한 API(자물쇠 표시)를 써 보는 방법**
1. [구글로 로그인](/api/auth/google)합니다. 로그인하면 서비스 홈으로 넘어갑니다.
2. 이 화면으로 돌아와 **Try it out → Execute**를 누릅니다. 로그인 쿠키는 브라우저가 알아서 보냅니다. Authorize 버튼은 쓰지 않습니다.
`;

// main.ts에서 setupApp 다음에 부릅니다. 문서에도 /api가 붙은 주소가 나옵니다.
export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('익명 고민 재판소 API')
    .setDescription(description)
    .setVersion('1.0')
    .addCookieAuth(SESSION_COOKIE)
    .addTag('로그인')
    .addTag('고민 접수', '제출 → AI 검사 → 선택지 확인 → 재판 열기')
    .addTag('고민')
    .addTag('투표')
    .addTag('댓글')
    .addTag('내 활동')
    .addTag('서버 확인')
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    { useGlobalPrefix: true, customSiteTitle: '익명 고민 재판소 API' },
  );
}

class ErrorDto {
  @ApiProperty({
    enum: Object.keys(apiErrors),
    enumName: 'ErrorCode',
    description: '화면에서는 이 값으로 오류를 구분합니다.',
  })
  code: ErrorCode;

  @ApiProperty({ description: '화면에 그대로 보여 줄 수 있는 문구' })
  message: string;
}

// 이 API에서 날 수 있는 오류를 문서에 적습니다. 예: @ApiErrors('NOT_FOUND', 'OWN_CASE')
export function ApiErrors(...codes: ErrorCode[]) {
  const statuses = [...new Set(codes.map((code) => apiErrors[code][0]))];
  return applyDecorators(
    ...statuses.map((status) => {
      const sameStatus = codes.filter((code) => apiErrors[code][0] === status);
      return ApiResponse({
        status,
        type: ErrorDto,
        description: sameStatus.join(', '),
        examples: Object.fromEntries(
          sameStatus.map((code) => [
            code,
            { summary: code, value: { code, message: apiErrors[code][1] } },
          ]),
        ),
      });
    }),
  );
}

// 로그인이 필요한 API라고 문서에 적습니다. 실제로 막는 것은 LoginGuard입니다.
export const ApiLogin = () =>
  applyDecorators(ApiCookieAuth(), ApiErrors('LOGIN_REQUIRED'));
