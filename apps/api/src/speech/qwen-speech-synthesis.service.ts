import { Injectable } from '@nestjs/common';
import { SpeechSynthesisProvider } from './speech-synthesis.provider';
import { SpeechSynthesisService } from './speech-synthesis.service';

type QwenTtsResponse = {
  code?: string;
  message?: string;
  output?: { audio?: { data?: string; url?: string } };
};

const LEGACY_VOICE_MAP: Record<string, string> = {
  'en-US-AriaNeural': 'Jennifer',
  'en-US-GuyNeural': 'Kai',
  'en-GB-SoniaNeural': 'Serena',
  'en-GB-RyanNeural': 'Kai',
  'en-AU-NatashaNeural': 'Cherry',
  'en-IN-NeerjaNeural': 'Serena',
};

@Injectable()
export class QwenSpeechSynthesisService implements SpeechSynthesisProvider {
  private readonly endpoint =
    process.env.QWEN_TTS_ENDPOINT ||
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';

  constructor(private readonly edgeFallback: SpeechSynthesisService) {}

  async synthesize(text: string, voice?: string): Promise<string | null> {
    if (!text.trim()) return null;
    try {
      const apiKey = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY;
      if (!apiKey) throw new Error('server API key is missing');
      const selectedVoice = LEGACY_VOICE_MAP[voice || ''] || voice || 'Jennifer';
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: process.env.QWEN_TTS_MODEL || 'qwen3-tts-flash',
          input: {
            text,
            voice: selectedVoice,
            language_type: /[\u3400-\u9fff]/.test(text) ? 'Chinese' : 'English',
          },
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as QwenTtsResponse;
      if (!response.ok || payload.code) {
        throw new Error(payload.message || `Qwen TTS returned ${response.status}`);
      }
      const audio = payload.output?.audio;
      if (audio?.data) return audio.data.replace(/^data:[^;]+;base64,/, '');
      if (audio?.url) {
        const audioResponse = await fetch(audio.url);
        if (!audioResponse.ok) throw new Error(`Qwen TTS audio download returned ${audioResponse.status}`);
        return Buffer.from(await audioResponse.arrayBuffer()).toString('base64');
      }
      throw new Error('Qwen TTS returned no audio');
    } catch (error) {
      console.error('Qwen TTS synthesis failed; using Edge TTS fallback:', error);
      return this.edgeFallback.synthesize(text, voice);
    }
  }
}
