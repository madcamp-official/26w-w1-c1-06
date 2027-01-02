import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CasesController } from './cases.controller.js';
import { CasesService } from './cases.service.js';
import { ClosingService } from './closing.service.js';
import { MyCasesController } from './my-cases.controller.js';

@Module({
  imports: [
    AuthModule,
    AiModule,
    // 테스트에서는 저절로 실행되지 않게 끕니다.
    ScheduleModule.forRoot({ cronJobs: process.env.NODE_ENV !== 'test' }),
  ],
  controllers: [CasesController, MyCasesController],
  providers: [CasesService, ClosingService],
  exports: [CasesService],
})
export class CasesModule {}
