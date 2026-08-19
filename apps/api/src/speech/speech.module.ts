import { Module } from '@nestjs/common';
import { SPEECH_SYNTHESIS_PROVIDER } from './speech-synthesis.provider';
import { SpeechSynthesisService } from './speech-synthesis.service';

@Module({
  providers: [
    SpeechSynthesisService,
    {
      provide: SPEECH_SYNTHESIS_PROVIDER,
      useExisting: SpeechSynthesisService,
    },
  ],
  exports: [SPEECH_SYNTHESIS_PROVIDER, SpeechSynthesisService],
})
export class SpeechModule {}
