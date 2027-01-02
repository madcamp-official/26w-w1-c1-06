import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Text } from '../common/text.decorator.js';
import { voteChoice } from '../db/schema.js';

export class CreateCommentDto {
  @ApiProperty({ minLength: 1, maxLength: 300, example: '의견 감사합니다!' })
  @Text('댓글은', 300)
  body: string;

  // 답글을 달 원댓글의 번호. 댓글이면 비워 둡니다.
  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: null,
    description: '답글을 달 원댓글의 번호. 댓글이면 비우거나 null',
  })
  @IsOptional()
  @IsInt({ message: '답글을 달 댓글을 확인해 주세요.' })
  @Min(1, { message: '답글을 달 댓글을 확인해 주세요.' })
  @Max(2_147_483_647, { message: '답글을 달 댓글을 확인해 주세요.' })
  parentId?: number | null;
}

// 여기부터는 응답의 모양입니다.
export class CommentDto {
  @ApiProperty({ example: 58 })
  id: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 55,
    description: '답글이면 원댓글의 번호, 댓글이면 null',
  })
  parentId: number | null;

  @ApiProperty({ example: '익명의 고라니' })
  nickname: string;

  @ApiProperty({
    example: true,
    description: '고민을 올린 글쓴이의 댓글인지. true면 "의뢰인"으로 표시',
  })
  isAuthor: boolean;

  @ApiProperty({
    enum: voteChoice.enumValues,
    nullable: true,
    example: null,
    description: '쓴 사람이 투표한 선택지. 투표하지 않았으면 null',
  })
  choice: (typeof voteChoice.enumValues)[number] | null;

  @ApiProperty({ example: '의견 감사합니다!' })
  body: string;

  @ApiProperty({ example: '2027-01-01T05:40:00.000Z' })
  createdAt: Date;
}

export class CommentListDto {
  @ApiProperty({ type: [CommentDto] })
  items: CommentDto[];
}
