import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ApiLogin } from '../common/swagger.js';
import { CaseListDto } from './cases.dto.js';
import { CasesService } from './cases.service.js';

// 내 활동 API
@ApiTags('내 활동')
@ApiLogin()
@Controller('me')
@UseGuards(LoginGuard)
export class MyCasesController {
  constructor(private readonly casesService: CasesService) {}

  // GET /api/me/cases: 내가 쓴 고민
  @Get('cases')
  @ApiOperation({ summary: '내가 쓴 고민' })
  @ApiOkResponse({ type: CaseListDto })
  listWritten(@UserId() userId: number): Promise<CaseListDto> {
    return this.casesService.listWritten(userId);
  }

  // GET /api/me/votes: 투표한 고민
  @Get('votes')
  @ApiOperation({ summary: '투표한 고민' })
  @ApiOkResponse({ type: CaseListDto })
  listVoted(@UserId() userId: number): Promise<CaseListDto> {
    return this.casesService.listVoted(userId);
  }
}
