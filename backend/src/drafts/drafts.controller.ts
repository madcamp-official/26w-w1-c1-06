import {
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ApiErrors, ApiLogin } from '../common/swagger.js';
import {
  AnswerDraftDto,
  CreateDraftDto,
  PublishDraftDto,
  PublishedDto,
  ReviewResultDto,
} from './drafts.dto.js';
import { DraftsService } from './drafts.service.js';

// 고민 접수 API. 모두 로그인해야 쓸 수 있습니다.
@ApiTags('고민 접수')
@ApiLogin()
@Controller('drafts')
@UseGuards(LoginGuard)
export class DraftsController {
  constructor(private readonly draftsService: DraftsService) {}

  // POST /api/drafts
  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: '고민 제출과 AI 검사',
    description:
      '몇 초 걸릴 수 있습니다. 작성하던 고민이 있으면 새 것으로 바뀝니다.',
  })
  @ApiOkResponse({ type: ReviewResultDto })
  @ApiErrors('VALIDATION_ERROR', 'AI_UNAVAILABLE')
  create(
    @UserId() userId: number,
    @Body() dto: CreateDraftDto,
  ): Promise<ReviewResultDto> {
    return this.draftsService.create(userId, dto);
  }

  // POST /api/drafts/31/answer
  @Post(':draftId/answer')
  @HttpCode(200)
  @ApiOperation({
    summary: '되묻기에 답하고 다시 검사',
    description: 'NEED_MORE는 다시 나오지 않습니다.',
  })
  @ApiOkResponse({ type: ReviewResultDto })
  @ApiErrors('VALIDATION_ERROR', 'NOT_FOUND', 'DRAFT_STATUS', 'AI_UNAVAILABLE')
  answer(
    @UserId() userId: number,
    @Param('draftId', ParseIdPipe) draftId: number,
    @Body() dto: AnswerDraftDto,
  ): Promise<ReviewResultDto> {
    return this.draftsService.answer(userId, draftId, dto);
  }

  // POST /api/drafts/31/publish: 재판이 열리면 201, 고친 선택지가 통과하지 못하면 200
  @Post(':draftId/publish')
  @ApiOperation({
    summary: '재판 열기',
    description:
      '선택지를 확정하고 판결문을 만든 뒤 공개합니다. AI가 느리면 1분쯤 걸릴 수 있습니다.',
  })
  @ApiCreatedResponse({ type: PublishedDto, description: '재판이 열림' })
  @ApiOkResponse({
    type: ReviewResultDto,
    description: '고친 선택지가 통과하지 못함 (REJECTED 또는 CRISIS)',
  })
  @ApiErrors('VALIDATION_ERROR', 'NOT_FOUND', 'DRAFT_STATUS', 'AI_UNAVAILABLE')
  async publish(
    @UserId() userId: number,
    @Param('draftId', ParseIdPipe) draftId: number,
    @Body() dto: PublishDraftDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PublishedDto | ReviewResultDto> {
    const result = await this.draftsService.publish(userId, draftId, dto);
    res.status('caseId' in result ? 201 : 200);
    return result;
  }
}
