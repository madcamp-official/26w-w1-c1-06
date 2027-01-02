import { Injectable } from '@nestjs/common';
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  isNotNull,
  ne,
  type SQL,
} from 'drizzle-orm';
import { ApiError } from '../common/api-error.js';
import { DbService } from '../db/db.service.js';
import { cases, comments, users, votes } from '../db/schema.js';
import type { ListCasesDto } from './cases.dto.js';
import { koreanToday } from './korean-today.js';

const PAGE_SIZE = 9;

// 공개된 고민을 조회하고 삭제합니다. viewerId는 보는 사람의 id이고, 로그인하지 않았으면 null입니다.
@Injectable()
export class CasesService {
  constructor(private readonly dbService: DbService) {}

  // 고민 목록을 9개씩 보냅니다.
  async list(
    viewerId: number | null,
    { status, sort, category, page }: ListCasesDto,
  ) {
    const isOpen = status === 'open';
    // 진행 중이면 최근에 공개한 순서, 끝난 사건이면 최근에 끝난 순서
    const latest = desc(isOpen ? cases.createdAt : cases.closesAt);

    const rows = await this.selectCases(viewerId)
      .where(
        and(
          isOpen ? eq(cases.status, 'OPEN') : ne(cases.status, 'OPEN'),
          category && eq(cases.category, category),
        ),
      )
      .orderBy(
        ...(sort === 'votes' ? [desc(cases.voteCount)] : []),
        latest,
        desc(cases.id),
      )
      // 하나 더 가져와서 다음 페이지가 있는지 확인합니다.
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE);

    return {
      items: rows.slice(0, PAGE_SIZE).map((row) => toCard(row, viewerId)),
      hasMore: rows.length > PAGE_SIZE,
    };
  }

  // 오늘의 고민을 보냅니다. 마감됐어도 다음 0시까지 그대로입니다.
  async getToday(viewerId: number | null) {
    const [row] = await this.selectCases(viewerId).where(
      eq(cases.featuredOn, koreanToday),
    );
    return { item: row ? toCard(row, viewerId) : null };
  }

  // 재판 중인 고민을 투표수가 많은 순서로 10개까지 보냅니다.
  // 투표수가 같으면 댓글이 많은 순서, 그것도 같으면 남은 시간이 적은 순서입니다.
  async getTop10(viewerId: number | null) {
    const rows = await this.selectCases(viewerId)
      .where(eq(cases.status, 'OPEN'))
      .orderBy(
        desc(cases.voteCount),
        desc(this.countComments()),
        asc(cases.closesAt),
        desc(cases.id),
      )
      .limit(10);
    return { items: rows.map((row) => toCard(row, viewerId)) };
  }

  // 내가 쓴 고민
  listWritten(userId: number) {
    return this.listMine(userId, eq(cases.authorId, userId));
  }

  // 내가 투표한 고민
  listVoted(userId: number) {
    return this.listMine(userId, isNotNull(votes.id));
  }

  // 재판 중인 것부터, 그 안에서는 투표수가 많은 순서로 모두 보냅니다.
  private async listMine(userId: number, where: SQL) {
    const rows = await this.selectCases(userId)
      .where(where)
      .orderBy(
        desc(eq(cases.status, 'OPEN')),
        desc(cases.voteCount),
        desc(cases.id),
      );
    return { items: rows.map((row) => toCard(row, userId)) };
  }

  async getDetail(viewerId: number | null, caseId: number) {
    const [row] = await this.selectCases(viewerId).where(eq(cases.id, caseId));
    if (!row) throw new ApiError('NOT_FOUND');
    return toDetail(row, viewerId, await this.findOpinions(row));
  }

  // 내 고민을 지웁니다. 투표와 댓글은 DB가 함께 지웁니다.
  async delete(userId: number, caseId: number) {
    const deleted = await this.dbService.db
      .delete(cases)
      .where(and(eq(cases.id, caseId), eq(cases.authorId, userId)))
      .returning({ id: cases.id });
    if (deleted.length > 0) return;

    await this.getDetail(userId, caseId); // 없는 고민이면 NOT_FOUND
    throw new ApiError('NOT_AUTHOR');
  }

  // 판결이 완료됐으면 이긴 편의 최근 의견을 2개까지 가져옵니다.
  private async findOpinions({ id, result }: CaseRow) {
    if (!result) return [];
    const rows = await this.dbService.db
      .select({ opinion: votes.opinion })
      .from(votes)
      .where(
        and(
          eq(votes.caseId, id),
          eq(votes.choice, result),
          isNotNull(votes.opinion),
        ),
      )
      .orderBy(desc(votes.createdAt), desc(votes.id))
      .limit(2);
    return rows.map(({ opinion }) => opinion!); // null은 위에서 뺐습니다.
  }

  private countComments() {
    return this.dbService.db.$count(comments, eq(comments.caseId, cases.id));
  }

  // 고민에 글쓴이 별명, 내 투표, 댓글 수를 붙여서 가져옵니다.
  private selectCases(viewerId: number | null) {
    const { db } = this.dbService;
    return db
      .select({
        ...getTableColumns(cases),
        authorNickname: users.nickname,
        myChoice: votes.choice,
        commentCount: this.countComments(),
      })
      .from(cases)
      .innerJoin(users, eq(users.id, cases.authorId))
      .leftJoin(
        votes,
        // id는 1부터라서, 로그인하지 않았으면(0) 아무 투표도 붙지 않습니다.
        and(eq(votes.caseId, cases.id), eq(votes.userId, viewerId ?? 0)),
      );
  }
}

type CaseRow = typeof cases.$inferSelect & {
  authorNickname: string;
  myChoice: (typeof votes.$inferSelect)['choice'] | null;
  commentCount: number;
};

const toVotes = ({ votesA, votesB, votesNeither }: CaseRow) => ({
  a: votesA,
  b: votesB,
  neither: votesNeither,
});

// 목록의 카드 모양(docs/api-spec.md의 CaseCard)으로 바꿉니다.
function toCard(row: CaseRow, viewerId: number | null) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    body: row.body,
    status: row.status,
    extended: row.extended,
    voteCount: row.voteCount,
    commentCount: row.commentCount,
    closesAt: row.closesAt,
    isMine: row.authorId === viewerId,
    voted: row.myChoice !== null,
    // 진행 중인 득표율은 글쓴이와 투표한 사람에게도 상세에서만 보여 줍니다.
    votes: row.status === 'OPEN' ? null : toVotes(row),
    decision: row.decision,
  };
}

// 상세 모양으로 바꿉니다. 득표율은 결과를 볼 수 있는 사람에게만 보냅니다.
function toDetail(row: CaseRow, viewerId: number | null, opinions: string[]) {
  const { myChoice } = row;
  const isOpen = row.status === 'OPEN';
  const isAuthor = row.authorId === viewerId;
  const canSeeResult = !isOpen || isAuthor || myChoice !== null;
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    body: row.body,
    optionA: row.optionA,
    optionB: row.optionB,
    verdictA: row.verdictA,
    verdictB: row.verdictB,
    authorNickname: row.authorNickname,
    status: row.status,
    result: row.result,
    extended: row.extended,
    voteCount: row.voteCount,
    commentCount: row.commentCount,
    createdAt: row.createdAt,
    closesAt: row.closesAt,
    votes: canSeeResult ? toVotes(row) : null,
    decision: row.decision,
    opinions,
    viewer: {
      isAuthor,
      myChoice,
      canVote: viewerId !== null && isOpen && !isAuthor && myChoice === null,
      canSeeResult,
    },
  };
}
