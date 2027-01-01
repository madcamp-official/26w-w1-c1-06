import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// @Global이라 다른 모듈에서 따로 import하지 않아도 PrismaService를 쓸 수 있습니다.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
