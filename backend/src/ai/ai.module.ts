import { Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { GeminiService } from './gemini.service.js';

@Module({
  providers: [AiService, GeminiService],
  exports: [AiService],
})
export class AiModule {}
