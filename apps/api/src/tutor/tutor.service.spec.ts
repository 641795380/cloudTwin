import { Test } from '@nestjs/testing';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import {
  SPEECH_SYNTHESIS_PROVIDER,
  SpeechSynthesisProvider,
} from '../speech/speech-synthesis.provider';
import { TutorService } from './tutor.service';

describe('TutorService', () => {
  const aiModel: jest.Mocked<AiModelProvider> = {
    generateText: jest.fn(),
    generateStructured: jest.fn(),
    generateWithAudio: jest.fn(),
    transcribeAudio: jest.fn(),
  };
  const speech: jest.Mocked<SpeechSynthesisProvider> = {
    synthesize: jest.fn(),
  };
  let service: TutorService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        TutorService,
        { provide: AI_MODEL_PROVIDER, useValue: aiModel },
        { provide: SPEECH_SYNTHESIS_PROVIDER, useValue: speech },
      ],
    }).compile();
    service = module.get(TutorService);
  });

  it('passes audio, history, server key, and voice through the providers', async () => {
    aiModel.generateWithAudio.mockResolvedValue({
      userTranscript: 'Hi',
      correctedTranscript: 'Hi',
      corrections: [],
      vocabularySuggestions: [],
      pronunciationTips: [],
      tutorText: 'Tell me about your experience.',
    });
    speech.synthesize.mockResolvedValue('audio-base64');

    const result = await service.processChat(
      {
        audioBase64: 'input-audio',
        mimeType: 'audio/webm',
        history: [{ role: 'tutor', text: 'Welcome.' }],
        mode: 'business',
        scenario: 'job-interview',
        voice: 'en-GB-SoniaNeural',
      },
    );

    expect(aiModel.generateWithAudio).toHaveBeenCalledWith(
      expect.objectContaining({
        apiKey: expect.any(String),
        audioBase64: 'input-audio',
        history: [{ role: 'assistant', text: 'Welcome.' }],
      }),
    );
    expect(speech.synthesize).toHaveBeenCalledWith(
      'Tell me about your experience.',
      'en-GB-SoniaNeural',
    );
    expect(result.audioBase64).toBe('audio-base64');
  });

  it('normalizes optional feedback arrays and TTS failure', async () => {
    aiModel.generateWithAudio.mockResolvedValue({
      userTranscript: 'Hello',
      correctedTranscript: '',
      tutorText: 'Hello.',
    } as any);
    speech.synthesize.mockResolvedValue(null);

    const result = await service.processChat(
      {
        audioBase64: 'audio',
        mimeType: 'audio/webm',
        history: [],
        mode: 'casual',
      },
      'test-key',
    );

    expect(result.correctedTranscript).toBe('Hello');
    expect(result.corrections).toEqual([]);
    expect(result.vocabularySuggestions).toEqual([]);
    expect(result.pronunciationTips).toEqual([]);
    expect(result.audioBase64).toBe('');
  });

  it('uses the server API key without a client header', async () => {
    aiModel.generateWithAudio.mockResolvedValue({ userTranscript: 'Hello', correctedTranscript: 'Hello', corrections: [], vocabularySuggestions: [], pronunciationTips: [], tutorText: 'Welcome.' });
    speech.synthesize.mockResolvedValue(null);
    await expect(service.processChat({
        audioBase64: 'audio',
        mimeType: 'audio/webm',
        history: [],
        mode: 'casual',
      })).resolves.toEqual(expect.objectContaining({ tutorText: 'Welcome.' }));
    expect(aiModel.generateWithAudio).toHaveBeenCalledWith(expect.objectContaining({ apiKey: expect.any(String) }));
  });

  it('emits one complete SSE event', (done) => {
    aiModel.generateWithAudio.mockResolvedValue({
      userTranscript: 'Hello',
      correctedTranscript: 'Hello',
      corrections: [],
      vocabularySuggestions: [],
      pronunciationTips: [],
      tutorText: 'Welcome.',
    });
    speech.synthesize.mockResolvedValue('audio');
    const events: any[] = [];

    service
      .processChatStream(
        {
          audioBase64: 'audio',
          mimeType: 'audio/webm',
          history: [],
          mode: 'casual',
        },
        'test-key',
      )
      .subscribe({
        next: (event) => events.push(JSON.parse(event.data as string)),
        error: done,
        complete: () => {
          expect(events).toHaveLength(1);
          expect(events[0]).toEqual(expect.objectContaining({ type: 'complete' }));
          done();
        },
      });
  });
});
