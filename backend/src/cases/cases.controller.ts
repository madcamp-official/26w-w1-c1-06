import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  LoginGuard,
  OptionalLoginGuard,
  UserId,
  ViewerId,
} from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ListCasesDto } from './cases.dto.js';
import { CasesService } from './cases.service.js';

// 고민 API. 조회는 로그인하지 않아도 할 수 있습니다.
@Controller('cases')
@UseGuards(OptionalLoginGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  // GET /api/cases?status=closed&category=WORK&sort=latest&page=2
  @Get()
  list(@ViewerId() viewerId: number | null, @Query() query: ListCasesDto) {
    return this.casesService.list(viewerId, query);
  }

  // today와 top10은 :caseId보다 위에 있어야 고민 번호로 읽히지 않습니다.
  // GET /api/cases/today
  @Get('today')
  getToday(@ViewerId() viewerId: number | null) {
    return this.casesService.getToday(viewerId);
  }

  // GET /api/cases/top10
  @Get('top10')
  getTop10(@ViewerId() viewerId: number | null) {
    return this.casesService.getTop10(viewerId);
  }

  // GET /api/cases/13
  @Get(':caseId')
  getDetail(
    @ViewerId() viewerId: number | null,
    @Param('caseId', ParseIdPipe) caseId: number,
  ) {
    return this.casesService.getDetail(viewerId, caseId);
  }

  // DELETE /api/cases/13
  @Delete(':caseId')
  @HttpCode(204)
  @UseGuards(LoginGuard)
  delete(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
  ) {
    return this.casesService.delete(userId, caseId);
  }
}
