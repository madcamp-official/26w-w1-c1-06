import { Injectable } from '@nestjs/common';
import { and, desc, eq, type SQL, sql } from 'drizzle-orm';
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

  // 댓글을 최신순으로 모두 보냅니다.
  async list(viewerId: number | null, caseId: number) {
    await this.checkAccess(viewerId, caseId);
    return { items: await this.findComments(eq(comments.caseId, caseId)) };
  }

  // 댓글을 저장하고, 저장한 댓글을 목록과 같은 모양으로 돌려줍니다.
  async create(userId: number, caseId: number, { body }: CreateCommentDto) {
    await this.checkAccess(userId, caseId);
    const [{ id }] = await this.dbService.db
      .insert(comments)
      .values({ caseId, userId, body })
      .returning({ id: comments.id });
    const [comment] = await this.findComments(eq(comments.id, id));
    return comment;
  }

  // 댓글은 결과를 볼 수 있는 사람만 보고 쓸 수 있습니다.
  private async checkAccess(viewerId: number | null, caseId: number) {
    const { viewer } = await this.casesService.getDetail(viewerId, caseId);
    if (!viewer.canSeeResult) throw new ApiError('RESULT_HIDDEN');
  }

  private findComments(where: SQL) {
    return this.dbService.db
      .select({
        id: comments.id,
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
      .orderBy(desc(comments.createdAt), desc(comments.id));
  }
}
