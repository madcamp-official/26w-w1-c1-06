import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { Text } from '../common/text.decorator.js';
import { voteChoice } from '../db/schema.js';

export class CreateVoteDto {
  @ApiProperty({ enum: voteChoice.enumValues, example: 'NEITHER' })
  @IsIn(voteChoice.enumValues, { message: '선택지를 골라 주세요.' })
  choice: (typeof voteChoice.enumValues)[number];

  // "둘 다 아니다"를 골랐으면 꼭 있어야 합니다.
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 300,
    example: '이름은 남기되 맡은 역할을 따로 적으면 어떨까요?',
    description: 'NEITHER면 필수. 마감 후 판결에만 씁니다.',
  })
  @IsOptional()
  @Text('의견은', 300)
  opinion?: string | null;
}
