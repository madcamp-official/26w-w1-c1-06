import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { VotesController } from './votes.controller.js';
import { VotesService } from './votes.service.js';

@Module({
  imports: [AuthModule, CasesModule],
  controllers: [VotesController],
  providers: [VotesService],
})
export class VotesModule {}
