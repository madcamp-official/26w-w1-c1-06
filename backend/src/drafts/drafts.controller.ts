import {
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import {
  AnswerDraftDto,
  CreateDraftDto,
  PublishDraftDto,
} from './drafts.dto.js';
import { DraftsService } from './drafts.service.js';

// 고민 접수 API. 모두 로그인해야 쓸 수 있습니다.
@Controller('drafts')
@UseGuards(LoginGuard)
export class DraftsController {
  constructor(private readonly draftsService: DraftsService) {}

  // POST /api/drafts
  @Post()
  @HttpCode(200)
  create(@UserId() userId: number, @Body() dto: CreateDraftDto) {
    return this.draftsService.create(userId, dto);
  }

  // POST /api/drafts/31/answer
  @Post(':draftId/answer')
  @HttpCode(200)
  answer(
    @UserId() userId: number,
    @Param('draftId', ParseIdPipe) draftId: number,
    @Body() dto: AnswerDraftDto,
  ) {
    return this.draftsService.answer(userId, draftId, dto);
  }

  // POST /api/drafts/31/publish: 재판이 열리면 201, 고친 선택지가 통과하지 못하면 200
  @Post(':draftId/publish')
  async publish(
    @UserId() userId: number,
    @Param('draftId', ParseIdPipe) draftId: number,
    @Body() dto: PublishDraftDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.draftsService.publish(userId, draftId, dto);
    res.status('caseId' in result ? 201 : 200);
    return result;
  }
}
