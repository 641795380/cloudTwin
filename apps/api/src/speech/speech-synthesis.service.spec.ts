import { EventEmitter } from 'events';
import { MsEdgeTTS } from 'msedge-tts';
import { SpeechSynthesisService } from './speech-synthesis.service';

jest.mock('msedge-tts');

describe('SpeechSynthesisService', () => {
  const mockedTts = MsEdgeTTS as jest.MockedClass<typeof MsEdgeTTS>;
  const service = new SpeechSynthesisService();

  beforeEach(() => jest.resetAllMocks());

  it('returns MP3 bytes as base64', async () => {
    const stream = new EventEmitter();
    mockedTts.mockImplementation(
      () =>
        ({
          setMetadata: jest.fn().mockResolvedValue(undefined),
          toStream: jest.fn().mockImplementation(() => {
            queueMicrotask(() => {
              stream.emit('data', Buffer.from('mp3'));
              stream.emit('end');
            });
            return { audioStream: stream };
          }),
        }) as any,
    );

    await expect(service.synthesize('Hello', 'en-US-AriaNeural')).resolves.toBe(
      Buffer.from('mp3').toString('base64'),
    );
  });

  it('returns null when Edge TTS fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockedTts.mockImplementation(
      () =>
        ({
          setMetadata: jest.fn().mockRejectedValue(new Error('offline')),
        }) as any,
    );
    await expect(service.synthesize('Hello')).resolves.toBeNull();
  });
});
