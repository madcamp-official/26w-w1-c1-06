import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

// 앱의 시작점이 되는 모듈입니다. 새 기능 모듈을 만들면 imports에 추가하세요.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // .env 파일을 읽습니다.
    PrismaModule,
    HealthModule,
  ],
})
export class AppModule {}
