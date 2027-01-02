import { ApiProperty } from '@nestjs/swagger';

export class HealthDto {
  @ApiProperty({ example: 'ok' })
  server: string;

  @ApiProperty({ example: 'ok' })
  database: string;
}
