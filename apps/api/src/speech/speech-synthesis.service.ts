import { Injectable } from '@nestjs/common';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { SpeechSynthesisProvider } from './speech-synthesis.provider';

@Injectable()
export class SpeechSynthesisService implements SpeechSynthesisProvider {
  async synthesize(text: string, voice?: string): Promise<string | null> {
    const tts = new MsEdgeTTS();
    const edgeVoices: Record<string, string> = {
      Jennifer: 'en-US-AriaNeural',
      Cherry: 'en-US-AriaNeural',
      Serena: 'en-GB-SoniaNeural',
      Kai: 'en-US-GuyNeural',
      Nofish: 'en-GB-RyanNeural',
    };
    const selectedVoice = edgeVoices[voice || ''] || voice || 'en-US-AriaNeural';

    try {
      await tts.setMetadata(
        selectedVoice,
        OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
      );

      return await new Promise<string>((resolve, reject) => {
        const { audioStream } = tts.toStream(text);
        const chunks: Buffer[] = [];

        audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
        audioStream.on('end', () => {
          resolve(Buffer.concat(chunks).toString('base64'));
        });
        audioStream.on('error', reject);
      });
    } catch (error) {
      console.error('Edge TTS synthesis failed:', error);
      return null;
    }
  }
}
