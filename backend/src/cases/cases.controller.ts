import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { OptionalLoginGuard, ViewerId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ListCasesDto } from './cases.dto.js';
import { CasesService } from './cases.service.js';

// 고민 조회 API. 로그인하지 않아도 볼 수 있습니다.
@Controller('cases')
@UseGuards(OptionalLoginGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  // GET /api/cases?status=closed&category=WORK&sort=latest&page=2
  @Get()
  list(@ViewerId() viewerId: number | null, @Query() query: ListCasesDto) {
    return this.casesService.list(viewerId, query);
  }

  // GET /api/cases/13
  @Get(':caseId')
  getDetail(
    @ViewerId() viewerId: number | null,
    @Param('caseId', ParseIdPipe) caseId: number,
  ) {
    return this.casesService.getDetail(viewerId, caseId);
  }
}
