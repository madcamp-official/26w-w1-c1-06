import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DbService } from '../db/db.service.js';

// service는 실제 로직을 담당합니다. 여기서는 DB에 연결되는지만 확인합니다.
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly dbService: DbService) {}

  async check() {
    try {
      await this.dbService.db.execute(sql`SELECT 1`);
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException('DB에 연결할 수 없습니다.');
    }
    return { server: 'ok', database: 'ok' };
  }
}
