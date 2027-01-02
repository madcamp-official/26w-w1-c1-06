import { Text } from '../common/text.decorator.js';

export class CreateCommentDto {
  @Text('댓글은', 300)
  body: string;
}
