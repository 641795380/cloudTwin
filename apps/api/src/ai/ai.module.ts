import { Module } from '@nestjs/common';
import { AI_MODEL_PROVIDER } from './ai-model.provider';
import { QwenService } from './qwen.service';
import { BailianAgentService } from './bailian-agent.service';

@Module({
  providers: [
    QwenService,
    BailianAgentService,
    {
      provide: AI_MODEL_PROVIDER,
      useExisting: BailianAgentService,
    },
  ],
  exports: [AI_MODEL_PROVIDER, BailianAgentService, QwenService],
})
export class AiModule {}
