import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { CaseDetailDto } from '../cases/cases.dto.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ApiErrors, ApiLogin } from '../common/swagger.js';
import { CreateVoteDto } from './votes.dto.js';
import { VotesService } from './votes.service.js';

@ApiTags('투표')
@ApiLogin()
@Controller('cases/:caseId/votes')
@UseGuards(LoginGuard)
export class VotesController {
  constructor(private readonly votesService: VotesService) {}

  // POST /api/cases/13/votes
  @Post()
  @ApiOperation({
    summary: '투표',
    description: '고민당 한 번이고 바꿀 수 없습니다.',
  })
  @ApiCreatedResponse({
    type: CaseDetailDto,
    description: '득표율이 열린 고민 상세',
  })
  @ApiErrors(
    'VALIDATION_ERROR',
    'OWN_CASE',
    'NOT_FOUND',
    'ALREADY_VOTED',
    'VOTING_CLOSED',
  )
  create(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
    @Body() dto: CreateVoteDto,
  ): Promise<CaseDetailDto> {
    return this.votesService.create(userId, caseId, dto);
  }
}
