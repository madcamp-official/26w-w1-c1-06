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
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  LoginGuard,
  OptionalLoginGuard,
  UserId,
  ViewerId,
} from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ApiErrors, ApiLogin } from '../common/swagger.js';
import {
  CaseDetailDto,
  CaseListDto,
  CasePageDto,
  ListCasesDto,
  TodayCaseDto,
} from './cases.dto.js';
import { CasesService } from './cases.service.js';

// 고민 API. 조회는 로그인하지 않아도 할 수 있습니다.
@ApiTags('고민')
@Controller('cases')
@UseGuards(OptionalLoginGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  // GET /api/cases?status=closed&category=WORK&sort=latest&page=2
  @Get()
  @ApiOperation({ summary: '고민 목록', description: '9개씩 보냅니다.' })
  @ApiOkResponse({ type: CasePageDto })
  @ApiErrors('VALIDATION_ERROR')
  list(
    @ViewerId() viewerId: number | null,
    @Query() query: ListCasesDto,
  ): Promise<CasePageDto> {
    return this.casesService.list(viewerId, query);
  }

  // today와 top10은 :caseId보다 위에 있어야 고민 번호로 읽히지 않습니다.
  // GET /api/cases/today
  @Get('today')
  @ApiOperation({
    summary: '오늘의 고민',
    description: '매일 0시(한국 시간)에 뽑고, 다음 0시까지 같은 고민입니다.',
  })
  @ApiOkResponse({ type: TodayCaseDto })
  getToday(@ViewerId() viewerId: number | null): Promise<TodayCaseDto> {
    return this.casesService.getToday(viewerId);
  }

  // GET /api/cases/top10
  @Get('top10')
  @ApiOperation({
    summary: '고민 TOP 10',
    description:
      '재판 중인 고민을 투표수가 많은 순서로 10개까지 보냅니다. 투표수가 같으면 댓글이 많은 순서, 그것도 같으면 남은 시간이 적은 순서입니다.',
  })
  @ApiOkResponse({ type: CaseListDto })
  getTop10(@ViewerId() viewerId: number | null): Promise<CaseListDto> {
    return this.casesService.getTop10(viewerId);
  }

  // GET /api/cases/13
  @Get(':caseId')
  @ApiOperation({ summary: '고민 상세' })
  @ApiOkResponse({ type: CaseDetailDto })
  @ApiErrors('NOT_FOUND')
  getDetail(
    @ViewerId() viewerId: number | null,
    @Param('caseId', ParseIdPipe) caseId: number,
  ): Promise<CaseDetailDto> {
    return this.casesService.getDetail(viewerId, caseId);
  }

  // DELETE /api/cases/13
  @Delete(':caseId')
  @HttpCode(204)
  @UseGuards(LoginGuard)
  @ApiOperation({
    summary: '내 고민 삭제',
    description: '판결문, 투표, 의견, 댓글도 함께 지워집니다.',
  })
  @ApiNoContentResponse({ description: '삭제함' })
  @ApiLogin()
  @ApiErrors('NOT_AUTHOR', 'NOT_FOUND')
  delete(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
  ) {
    return this.casesService.delete(userId, caseId);
  }
}
