import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { CasesModule } from './cases/cases.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { DbModule } from './db/db.module.js';
import { DraftsModule } from './drafts/drafts.module.js';
import { HealthModule } from './health/health.module.js';
import { VotesModule } from './votes/votes.module.js';

// 앱의 시작점이 되는 모듈입니다. 새 기능 모듈을 만들면 imports에 추가하세요.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // .env 파일을 읽습니다.
    DbModule,
    HealthModule,
    AuthModule,
    DraftsModule,
    CasesModule,
    VotesModule,
    CommentsModule,
  ],
})
export class AppModule {}
