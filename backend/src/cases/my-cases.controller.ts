import { Controller, Get, UseGuards } from '@nestjs/common';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { CasesService } from './cases.service.js';

// 내 활동 API
@Controller('me')
@UseGuards(LoginGuard)
export class MyCasesController {
  constructor(private readonly casesService: CasesService) {}

  // GET /api/me/cases: 내가 쓴 고민
  @Get('cases')
  listWritten(@UserId() userId: number) {
    return this.casesService.listWritten(userId);
  }

  // GET /api/me/votes: 투표한 고민
  @Get('votes')
  listVoted(@UserId() userId: number) {
    return this.casesService.listVoted(userId);
  }
}
