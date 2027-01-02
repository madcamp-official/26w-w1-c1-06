import { Injectable } from '@nestjs/common';
import { and, eq, gt, ne, sql } from 'drizzle-orm';
import { CasesService } from '../cases/cases.service.js';
import { ApiError } from '../common/api-error.js';
import { DbService } from '../db/db.service.js';
import { cases, votes } from '../db/schema.js';
import type { CreateVoteDto } from './votes.dto.js';

// 고른 선택지의 득표수가 들어 있는 열
const countColumns = {
  A: 'votesA',
  B: 'votesB',
  NEITHER: 'votesNeither',
} as const;

@Injectable()
export class VotesService {
  constructor(
    private readonly dbService: DbService,
    private readonly casesService: CasesService,
  ) {}

  // 투표하고, 득표율이 열린 고민 상세를 돌려줍니다.
  async create(userId: number, caseId: number, dto: CreateVoteDto) {
    const { choice, opinion = null } = dto;
    if (choice === 'NEITHER' && opinion === null) {
      throw new ApiError('VALIDATION_ERROR', '의견을 적어 주세요.');
    }

    const column = countColumns[choice];
    // 중간에 오류가 나면 올린 득표수도 함께 취소됩니다.
    const isVoted = await this.dbService.db.transaction(async (tx) => {
      const counted = await tx
        .update(cases)
        .set({ [column]: sql`${cases[column]} + 1` })
        .where(
          and(
            eq(cases.id, caseId),
            eq(cases.status, 'OPEN'),
            gt(cases.closesAt, sql`now()`),
            ne(cases.authorId, userId),
          ),
        )
        .returning({ id: cases.id });
      if (counted.length === 0) return false;

      // 이미 투표했으면 저장되지 않습니다.
      const saved = await tx
        .insert(votes)
        .values({ caseId, userId, choice, opinion })
        .onConflictDoNothing({ target: [votes.caseId, votes.userId] })
        .returning({ id: votes.id });
      if (saved.length === 0) throw new ApiError('ALREADY_VOTED');
      return true;
    });

    const detail = await this.casesService.getDetail(userId, caseId);
    if (isVoted) return detail;

    // 투표할 수 없었던 이유를 알려 줍니다.
    if (detail.viewer.isAuthor) throw new ApiError('OWN_CASE');
    if (detail.viewer.myChoice) throw new ApiError('ALREADY_VOTED');
    throw new ApiError('VOTING_CLOSED');
  }
}
