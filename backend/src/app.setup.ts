import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { ApiError } from './common/api-error.js';

// 서버를 켤 때(main.ts)와 e2e 테스트가 똑같이 쓰는 설정입니다.
export function setupApp(app: INestApplication) {
  // 모든 API 주소 앞에 /api를 붙입니다. 예: /api/health
  app.setGlobalPrefix('api');
  // 요청에 담긴 쿠키를 req.cookies로 읽을 수 있게 합니다.
  app.use(cookieParser());
  // 요청 내용을 DTO 클래스에 적은 규칙으로 검사합니다.
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: ([first]) =>
        new ApiError(
          'VALIDATION_ERROR',
          Object.values(first?.constraints ?? {})[0],
        ),
    }),
  );
  // 브라우저에서 프론트(3000번)가 백엔드(4000번)를 부를 수 있게 허용합니다.
  app.enableCors({
    origin: app.get(ConfigService).getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
  });
}
