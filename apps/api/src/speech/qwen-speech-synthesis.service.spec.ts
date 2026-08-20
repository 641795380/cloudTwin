import { QwenSpeechSynthesisService } from './qwen-speech-synthesis.service';
import { SpeechSynthesisService } from './speech-synthesis.service';

describe('QwenSpeechSynthesisService', () => {
  const edge = { synthesize: jest.fn() } as unknown as SpeechSynthesisService;
  const originalFetch = global.fetch;
  const originalKey = process.env.BAILIAN_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BAILIAN_API_KEY = 'server-key';
  });
  afterAll(() => {
    global.fetch = originalFetch;
    if (originalKey) process.env.BAILIAN_API_KEY = originalKey;
    else delete process.env.BAILIAN_API_KEY;
  });

  it('downloads Qwen TTS audio and maps a legacy voice', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ output: { audio: { url: 'https://audio.test/result.wav' } } }) })
      .mockResolvedValueOnce({ ok: true, arrayBuffer: async () => Buffer.from('wav') }) as jest.Mock;
    const service = new QwenSpeechSynthesisService(edge);
    await expect(service.synthesize('Hello', 'en-US-AriaNeural')).resolves.toBe(Buffer.from('wav').toString('base64'));
    expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body).input.voice).toBe('Jennifer');
  });

  it('falls back to Edge TTS when Qwen TTS fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ message: 'offline' }) }) as jest.Mock;
    (edge.synthesize as jest.Mock).mockResolvedValue('edge-audio');
    await expect(new QwenSpeechSynthesisService(edge).synthesize('Hello', 'Kai')).resolves.toBe('edge-audio');
    expect(edge.synthesize).toHaveBeenCalledWith('Hello', 'Kai');
  });
});
