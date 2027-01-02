import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

// 앞뒤 공백을 뺀 글자 수가 1~max인지 확인합니다. DB의 varchar와 같은 방식으로 셉니다.
export function Text(label: string, max: number) {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    Matches(new RegExp(`^.{1,${max}}$`, 'su'), {
      message: `${label} 1~${max}자로 써 주세요.`,
    }),
  );
}
