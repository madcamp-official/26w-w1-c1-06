import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

// 관련 있는 controller와 service를 하나로 묶습니다.
@Module({
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
