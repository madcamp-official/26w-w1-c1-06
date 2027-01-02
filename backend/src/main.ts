import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { setupSwagger } from './common/swagger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  setupSwagger(app); // API 문서: /api/docs
  app.enableShutdownHooks();

  await app.listen(app.get(ConfigService).get('PORT', 4000));
}
await bootstrap();
