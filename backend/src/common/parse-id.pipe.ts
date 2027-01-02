import { Injectable, type PipeTransform } from '@nestjs/common';
import { ApiError } from './api-error.js';

const MAX_ID = 2_147_483_647; // DB의 integer에 들어가는 가장 큰 수

// 주소에 들어 있는 번호를 숫자로 바꿉니다. 번호가 아니면 없는 글로 봅니다.
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) {
      throw new ApiError('NOT_FOUND');
    }
    return id;
  }
}
