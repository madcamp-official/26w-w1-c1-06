import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthDto } from './health.dto.js';
import { HealthService } from './health.service.js';

// controller는 주소(URL)와 메서드를 연결합니다. 실제 일은 service에 맡깁니다.
@ApiTags('서버 확인')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  // GET /api/health
  @Get()
  @ApiOperation({ summary: '서버와 DB 연결 확인' })
  @ApiOkResponse({ type: HealthDto })
  @ApiServiceUnavailableResponse({ description: 'DB에 연결할 수 없음' })
  check(): Promise<HealthDto> {
    return this.healthService.check();
  }
}
