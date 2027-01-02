import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { DraftsController } from './drafts.controller.js';
import { DraftsService } from './drafts.service.js';

@Module({
  imports: [AiModule, AuthModule],
  controllers: [DraftsController],
  providers: [DraftsService],
})
export class DraftsModule {}
