import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { CreateVoteDto } from './votes.dto.js';
import { VotesService } from './votes.service.js';

@Controller('cases/:caseId/votes')
@UseGuards(LoginGuard)
export class VotesController {
  constructor(private readonly votesService: VotesService) {}

  // POST /api/cases/13/votes
  @Post()
  create(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
    @Body() dto: CreateVoteDto,
  ) {
    return this.votesService.create(userId, caseId, dto);
  }
}
