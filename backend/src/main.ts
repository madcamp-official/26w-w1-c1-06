import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // 브라우저에서 프론트(3000번)가 백엔드(4000번)를 부를 수 있게 허용합니다.
  app.enableCors({
    origin: config.get('FRONTEND_URL', 'http://localhost:3000'),
    credentials: true,
  });
  app.enableShutdownHooks();

  await app.listen(config.get('PORT', 4000));
}
await bootstrap();
