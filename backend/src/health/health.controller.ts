import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

// controller는 주소(URL)와 메서드를 연결합니다. 실제 일은 service에 맡깁니다.
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  // GET /api/health
  @Get()
  check() {
    return this.healthService.check();
  }
}
