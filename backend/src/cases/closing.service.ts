import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { and, desc, eq, gt, lte, not, notExists, sql } from 'drizzle-orm';
import { AiService } from '../ai/ai.service.js';
import { DbService } from '../db/db.service.js';
import { cases, votes } from '../db/schema.js';
import { koreanToday } from './korean-today.js';

type Case = typeof cases.$inferSelect;

const isExpired = and(
  eq(cases.status, 'OPEN'),
  lte(cases.closesAt, sql`now()`),
);

// 단독 1위인지
const { votesA, votesB, votesNeither } = cases;
const isAWinner = sql`${votesA} > ${votesB} AND ${votesA} > ${votesNeither}`;
const isBWinner = sql`${votesB} > ${votesA} AND ${votesB} > ${votesNeither}`;
const isNeitherWinner = sql`${votesNeither} > ${votesA} AND ${votesNeither} > ${votesB}`;
const hasWinner = sql`((${isAWinner}) OR (${isBWinner}) OR (${isNeitherWinner}))`;

// 아무리 늦어도 공개하고 72시간이 지나면 끝냅니다.
const lastClosesAt = sql`${cases.createdAt} + interval '72 hours'`;
// 단독 1위가 없으면 연장합니다. 한 표도 없으면 한 번만, 동점이면 72시간이 될 때까지 합니다.
const canExtend = sql`(NOT ${hasWinner} AND ${lastClosesAt} > now()
  AND (${cases.voteCount} > 0 OR NOT ${cases.extended}))`;

// 시간이 다 된 재판을 끝내고, 오늘의 고민을 뽑습니다.
@Injectable()
export class ClosingService {
  private readonly logger = new Logger(ClosingService.name);

  constructor(
    private readonly dbService: DbService,
    private readonly aiService: AiService,
  ) {}

  // 1분마다 실행합니다. AI가 늦어져 다음 실행과 겹쳐도, 한 재판은 한 번만 끝납니다.
  @Cron(CronExpression.EVERY_MINUTE)
  async run() {
    await this.extend();
    const closedCases = await this.close();
    await this.pickToday();
    for (const closed of closedCases) {
      if (closed.result === 'NEITHER') await this.writeDecision(closed);
    }
  }

  // 지금부터 12시간 동안 투표를 더 받습니다.
  private async extend() {
    await this.dbService.db
      .update(cases)
      .set({
        extended: true,
        closesAt: sql`LEAST(now() + interval '12 hours', ${lastClosesAt})`,
      })
      .where(and(isExpired, canExtend));
  }

  // 단독 1위가 있으면 판결 완료, 더 연장할 수도 없으면 판결 불가입니다.
  private close(): Promise<Case[]> {
    return this.dbService.db
      .update(cases)
      .set({
        status: sql`(CASE WHEN ${hasWinner} THEN 'CLOSED' ELSE 'DEFERRED' END)::case_status`,
        result: sql`(CASE WHEN ${isAWinner} THEN 'A' WHEN ${isBWinner} THEN 'B'
          WHEN ${isNeitherWinner} THEN 'NEITHER' END)::vote_choice`,
        decision: sql`CASE WHEN ${isAWinner} THEN ${cases.optionA} WHEN ${isBWinner} THEN ${cases.optionB}
          WHEN ${isNeitherWinner} THEN '둘 다 아니다' END`,
      })
      .where(and(isExpired, not(canExtend)))
      .returning();
  }

  // 오늘의 고민이 아직 없으면 재판 중인 고민 중 투표수 1위를 뽑습니다.
  // 0시가 지나거나 뽑힌 고민이 삭제되면 다음 실행 때 새로 뽑습니다.
  private async pickToday() {
    const { db } = this.dbService;
    const first = db
      .select({ id: cases.id })
      .from(cases)
      .where(and(eq(cases.status, 'OPEN'), gt(cases.closesAt, sql`now()`)))
      .orderBy(desc(cases.voteCount), desc(cases.createdAt), desc(cases.id))
      .limit(1);
    const picked = db
      .select({ id: cases.id })
      .from(cases)
      .where(eq(cases.featuredOn, koreanToday));
    await db
      .update(cases)
      .set({ featuredOn: koreanToday })
      .where(and(eq(cases.id, first), notExists(picked)));
  }

  // "둘 다 아니다"가 이기면 AI가 의견을 모아 새 판결을 씁니다. 실패하면 "둘 다 아니다"로 남습니다.
  private async writeDecision(closed: Case) {
    const { db } = this.dbService;
    try {
      const rows = await db
        .select({ opinion: votes.opinion })
        .from(votes)
        .where(and(eq(votes.caseId, closed.id), eq(votes.choice, 'NEITHER')))
        .orderBy(desc(votes.createdAt), desc(votes.id))
        .limit(100);
      const opinions = rows.flatMap(({ opinion }) => opinion ?? []);
      const decision = await this.aiService.writeDecision(closed, opinions);
      if (!decision) return;
      await db.update(cases).set({ decision }).where(eq(cases.id, closed.id));
    } catch {
      this.logger.warn(`${closed.id}번 고민의 새 판결을 쓰지 못했습니다.`);
    }
  }
}
