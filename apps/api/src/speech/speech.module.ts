import { Module } from '@nestjs/common';
import { SPEECH_SYNTHESIS_PROVIDER } from './speech-synthesis.provider';
import { SpeechSynthesisService } from './speech-synthesis.service';
import { QwenSpeechSynthesisService } from './qwen-speech-synthesis.service';

@Module({
  providers: [
    SpeechSynthesisService,
    QwenSpeechSynthesisService,
    {
      provide: SPEECH_SYNTHESIS_PROVIDER,
      useExisting: QwenSpeechSynthesisService,
    },
  ],
  exports: [SPEECH_SYNTHESIS_PROVIDER, QwenSpeechSynthesisService, SpeechSynthesisService],
})
export class SpeechModule {}
