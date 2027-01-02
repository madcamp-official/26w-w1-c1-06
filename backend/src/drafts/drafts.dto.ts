import { IsIn, IsOptional } from 'class-validator';
import type { Category } from '../ai/ai.service.js';
import { Text } from '../common/text.decorator.js';
import { caseCategory } from '../db/schema.js';

// 요청으로 받는 값과 그 규칙입니다.
export class CreateDraftDto {
  @IsIn(caseCategory.enumValues, { message: '카테고리를 골라 주세요.' })
  category: Category;

  @Text('제목은', 40)
  title: string;

  @Text('고민 내용은', 1000)
  body: string;

  // 비워 두면 null이고, AI가 제안합니다.
  @IsOptional()
  @Text('선택지 A는', 40)
  optionA?: string | null;

  @IsOptional()
  @Text('선택지 B는', 40)
  optionB?: string | null;
}

export class AnswerDraftDto {
  @Text('답은', 300)
  answer: string;
}

export class PublishDraftDto {
  @Text('선택지 A는', 40)
  optionA: string;

  @Text('선택지 B는', 40)
  optionB: string;
}
