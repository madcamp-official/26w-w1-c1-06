import { Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, type SQL, sql } from 'drizzle-orm';
import { CasesService } from '../cases/cases.service.js';
import { ApiError } from '../common/api-error.js';
import { DbService } from '../db/db.service.js';
import { cases, comments, users, votes } from '../db/schema.js';
import type { CreateCommentDto } from './comments.dto.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly dbService: DbService,
    private readonly casesService: CasesService,
  ) {}

  // 댓글과 답글을 오래된 순으로 모두 보냅니다.
  async list(userId: number, caseId: number) {
    await this.checkAccess(userId, caseId);
    return { items: await this.findComments(eq(comments.caseId, caseId)) };
  }

  // 댓글을 저장하고, 저장한 댓글을 목록과 같은 모양으로 돌려줍니다.
  async create(
    userId: number,
    caseId: number,
    { body, parentId }: CreateCommentDto,
  ) {
    await this.checkAccess(userId, caseId);
    if (parentId) await this.checkParent(caseId, parentId);
    const [{ id }] = await this.dbService.db
      .insert(comments)
      .values({ caseId, userId, parentId, body })
      .returning({ id: comments.id });
    const [comment] = await this.findComments(eq(comments.id, id));
    return comment;
  }

  // 댓글은 결과를 볼 수 있는 사람만 보고 쓸 수 있습니다.
  private async checkAccess(userId: number, caseId: number) {
    const { viewer } = await this.casesService.getDetail(userId, caseId);
    if (!viewer.canSeeResult) throw new ApiError('RESULT_HIDDEN');
  }

  // 답글은 같은 고민의 원댓글에만 달 수 있습니다. 답글에는 다시 답글을 달 수 없습니다.
  private async checkParent(caseId: number, parentId: number) {
    const count = await this.dbService.db.$count(
      comments,
      and(
        eq(comments.id, parentId),
        eq(comments.caseId, caseId),
        isNull(comments.parentId),
      ),
    );
    if (count === 0) {
      throw new ApiError('NOT_FOUND', '답글을 달 댓글을 찾을 수 없어요.');
    }
  }

  private findComments(where: SQL) {
    return this.dbService.db
      .select({
        id: comments.id,
        parentId: comments.parentId, // 답글이 아니면 null
        nickname: users.nickname,
        isAuthor: sql<boolean>`${comments.userId} = ${cases.authorId}`,
        choice: votes.choice, // 투표하지 않았으면 null
        body: comments.body,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .innerJoin(cases, eq(cases.id, comments.caseId))
      .leftJoin(
        votes,
        and(
          eq(votes.caseId, comments.caseId),
          eq(votes.userId, comments.userId),
        ),
      )
      .where(where)
      .orderBy(asc(comments.createdAt), asc(comments.id));
  }
}
