import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  LoginGuard,
  OptionalLoginGuard,
  UserId,
  ViewerId,
} from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { CreateCommentDto } from './comments.dto.js';
import { CommentsService } from './comments.service.js';

@Controller('cases/:caseId/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  // GET /api/cases/13/comments
  @Get()
  @UseGuards(OptionalLoginGuard)
  list(
    @ViewerId() viewerId: number | null,
    @Param('caseId', ParseIdPipe) caseId: number,
  ) {
    return this.commentsService.list(viewerId, caseId);
  }

  // POST /api/cases/13/comments
  @Post()
  @UseGuards(LoginGuard)
  create(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(userId, caseId, dto);
  }
}
