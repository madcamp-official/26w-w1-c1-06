import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { LoginGuard, UserId } from '../auth/login.guard.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { ApiErrors, ApiLogin } from '../common/swagger.js';
import {
  CommentDto,
  CommentListDto,
  CreateCommentDto,
} from './comments.dto.js';
import { CommentsService } from './comments.service.js';

// 댓글 API. 보는 것도 로그인해야 합니다.
@ApiTags('댓글')
@ApiLogin()
@Controller('cases/:caseId/comments')
@UseGuards(LoginGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  // GET /api/cases/13/comments
  @Get()
  @ApiOperation({
    summary: '댓글 보기',
    description:
      '댓글과 답글을 오래된 순으로 모두 보냅니다. 마감 전에는 글쓴이와 투표한 사람만 볼 수 있습니다.',
  })
  @ApiOkResponse({ type: CommentListDto })
  @ApiErrors('RESULT_HIDDEN', 'NOT_FOUND')
  list(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
  ): Promise<CommentListDto> {
    return this.commentsService.list(userId, caseId);
  }

  // POST /api/cases/13/comments
  @Post()
  @ApiOperation({
    summary: '댓글이나 답글 쓰기',
    description: '답글은 같은 고민의 원댓글에만 달 수 있습니다.',
  })
  @ApiCreatedResponse({ type: CommentDto })
  @ApiErrors('VALIDATION_ERROR', 'RESULT_HIDDEN', 'NOT_FOUND')
  create(
    @UserId() userId: number,
    @Param('caseId', ParseIdPipe) caseId: number,
    @Body() dto: CreateCommentDto,
  ): Promise<CommentDto> {
    return this.commentsService.create(userId, caseId, dto);
  }
}
