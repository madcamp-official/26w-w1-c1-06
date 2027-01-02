import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Text } from '../common/text.decorator.js';

export class CreateCommentDto {
  @Text('댓글은', 300)
  body: string;

  // 답글을 달 원댓글의 번호. 댓글이면 비워 둡니다.
  @IsOptional()
  @IsInt({ message: '답글을 달 댓글을 확인해 주세요.' })
  @Min(1, { message: '답글을 달 댓글을 확인해 주세요.' })
  @Max(2_147_483_647, { message: '답글을 달 댓글을 확인해 주세요.' })
  parentId?: number | null;
}
