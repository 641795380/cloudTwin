import { Module } from '@nestjs/common';
import { TutorController } from './tutor.controller';
import { TutorService } from './tutor.service';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { AiModule } from '../ai/ai.module';
import { SpeechModule } from '../speech/speech.module';

@Module({
  imports: [AiModule, SpeechModule],
  controllers: [TutorController],
  providers: [TutorService, RateLimitGuard],
  exports: [TutorService],
})
export class TutorModule {}
