import { IsIn, IsOptional } from 'class-validator';
import { Text } from '../common/text.decorator.js';
import { voteChoice } from '../db/schema.js';

export class CreateVoteDto {
  @IsIn(voteChoice.enumValues, { message: '선택지를 골라 주세요.' })
  choice: (typeof voteChoice.enumValues)[number];

  // "둘 다 아니다"를 골랐으면 꼭 있어야 합니다.
  @IsOptional()
  @Text('의견은', 300)
  opinion?: string | null;
}
