import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { CreateCommentDto } from './comments.dto.js';
import { CommentsService } from './comments.service.js';

// 댓글 API. 보는 것도 로그인해야 합니다.
@Controller('cases/:caseId/comments')
@UseGuards(LoginGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  // GET /api/cases/13/comments
  @Get()
  list(@UserId() userId: number, @Param('caseId', ParseIdPipe) caseId: number) {
    return this.commentsService.list(userId, caseId);
  }

  // POST /api/cases/13/comments
  @Post()
  create(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(userId, caseId, dto);
  }
}
