import { Global, Module } from '@nestjs/common';
import { DbService } from './db.service.js';

// @Global이라 다른 모듈에서 따로 import하지 않아도 DbService를 쓸 수 있습니다.
@Global()
@Module({
  providers: [DbService],
  exports: [DbService],
})
export class DbModule {}
