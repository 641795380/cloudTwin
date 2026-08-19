import { Module } from '@nestjs/common';
import { AI_MODEL_PROVIDER } from './ai-model.provider';
import { QwenService } from './qwen.service';

@Module({
  providers: [
    QwenService,
    {
      provide: AI_MODEL_PROVIDER,
      useExisting: QwenService,
    },
  ],
  exports: [AI_MODEL_PROVIDER, QwenService],
})
export class AiModule {}
