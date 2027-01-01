import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// service는 실제 로직을 담당합니다. 여기서는 DB에 연결되는지만 확인합니다.
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException('DB에 연결할 수 없습니다.');
    }
    return { server: 'ok', database: 'ok' };
  }
}
