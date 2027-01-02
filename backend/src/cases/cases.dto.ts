import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { Category } from '../ai/ai.service.js';
import { caseCategory } from '../db/schema.js';

// 고민 목록을 고르는 조건입니다. 주소에 없는 값은 여기 적은 기본값을 씁니다.
export class ListCasesDto {
  // closed에는 판결 완료와 판결 불가가 모두 들어갑니다.
  @IsIn(['open', 'closed'])
  status: 'open' | 'closed' = 'open';

  @IsIn(['votes', 'latest'])
  sort: 'votes' | 'latest' = 'votes';

  @IsOptional()
  @IsIn(caseCategory.enumValues)
  category?: Category;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  page: number = 1;
}
