import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { rejectReasons, type Category } from '../ai/ai.service.js';
import { Text } from '../common/text.decorator.js';
import { caseCategory } from '../db/schema.js';

// 요청으로 받는 값과 그 규칙입니다.
export class CreateDraftDto {
  @ApiProperty({ enum: caseCategory.enumValues, enumName: 'Category' })
  @IsIn(caseCategory.enumValues, { message: '카테고리를 골라 주세요.' })
  category: Category;

  @ApiProperty({
    minLength: 1,
    maxLength: 40,
    example: '친구가 제 사진을 말없이 SNS에 올렸어요',
  })
  @Text('제목은', 40)
  title: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 1000,
    example: '같이 놀러 가서 찍은 사진인데 저만 눈을 감고 있어요.',
  })
  @Text('고민 내용은', 1000)
  body: string;

  // 비워 두면 null이고, AI가 제안합니다.
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 40,
    example: '사진을 내려 달라고 한다',
    description: '비우면 AI가 제안합니다.',
  })
  @IsOptional()
  @Text('선택지 A는', 40)
  optionA?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 40,
    example: null,
    description: '비우면 AI가 제안합니다.',
  })
  @IsOptional()
  @Text('선택지 B는', 40)
  optionB?: string | null;
}

export class AnswerDraftDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 300,
    example: '내려 달라고 할지, 그냥 둘지 고민이에요.',
  })
  @Text('답은', 300)
  answer: string;
}

export class PublishDraftDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 40,
    example: '사진을 내려 달라고 한다',
  })
  @Text('선택지 A는', 40)
  optionA: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 40,
    example: '이번에는 그대로 둔다',
  })
  @Text('선택지 B는', 40)
  optionB: string;
}

// 여기부터는 응답의 모양입니다.
class DraftDto {
  @ApiProperty({ example: 31 })
  id: number;

  @ApiProperty({ enum: caseCategory.enumValues, enumName: 'Category' })
  category: Category;

  @ApiProperty({ example: '친구가 제 사진을 말없이 SNS에 올렸어요' })
  title: string;

  @ApiProperty({
    example: '같이 놀러 가서 찍은 사진인데 저만 눈을 감고 있어요.',
  })
  body: string;

  @ApiProperty({ type: String, example: '사진을 내려 달라고 한다' })
  optionA: string | null;

  @ApiProperty({ type: String, example: '이번에는 그대로 둔다' })
  optionB: string | null;

  @ApiProperty({ example: false, description: 'AI가 제안한 선택지인지' })
  optionAByAi: boolean;

  @ApiProperty({ example: true, description: 'AI가 제안한 선택지인지' })
  optionBByAi: boolean;
}

const outcomes = ['READY', 'NEED_MORE', 'REJECTED', 'CRISIS'] as const;

export class ReviewResultDto {
  @ApiProperty({
    enum: outcomes,
    description:
      'READY: 선택지 확인, NEED_MORE: 되묻기, REJECTED: 반려, CRISIS: 도움 안내',
  })
  outcome: (typeof outcomes)[number];

  @ApiPropertyOptional({ description: 'READY일 때만 있습니다.' })
  draft?: DraftDto;

  @ApiPropertyOptional({
    example: 31,
    description: 'NEED_MORE일 때만 있습니다.',
  })
  draftId?: number;

  @ApiPropertyOptional({
    enum: rejectReasons,
    description:
      'REJECTED일 때만 있습니다. PROHIBITED: 접수 불가, PERSONAL_INFO: 신상 정보, CANNOT_SPLIT: 둘로 나눌 수 없음',
  })
  reason?: (typeof rejectReasons)[number];
}

export class PublishedDto {
  @ApiProperty({ example: 120 })
  caseId: number;
}
