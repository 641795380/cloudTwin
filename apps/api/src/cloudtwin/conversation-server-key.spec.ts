import { AiModelProvider } from '../ai/ai-model.provider';
import { SpeechSynthesisProvider } from '../speech/speech-synthesis.provider';
import { ConversationService } from './conversation.service';
import { demo } from './test-fixture';

describe('ConversationService server API key', () => {
  const originalBailianKey = process.env.BAILIAN_API_KEY;
  const originalDashscopeKey = process.env.DASHSCOPE_API_KEY;
  const model = {
    generateStructured: jest.fn(),
    generateText: jest.fn(),
    generateWithAudio: jest.fn(),
    transcribeAudio: jest.fn(),
  } as jest.Mocked<AiModelProvider>;
  const speech = { synthesize: jest.fn() } as jest.Mocked<SpeechSynthesisProvider>;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.BAILIAN_API_KEY = 'server-key';
    delete process.env.DASHSCOPE_API_KEY;
  });

  afterAll(() => {
    if (originalBailianKey) process.env.BAILIAN_API_KEY = originalBailianKey;
    else delete process.env.BAILIAN_API_KEY;
    if (originalDashscopeKey) process.env.DASHSCOPE_API_KEY = originalDashscopeKey;
    else delete process.env.DASHSCOPE_API_KEY;
  });

  it('uses the server key when the browser sends no x-api-key header', async () => {
    model.transcribeAudio.mockResolvedValue('hello');
    model.generateStructured.mockResolvedValue({ coachText: 'Welcome', corrections: [] });
    speech.synthesize.mockResolvedValue(null);

    await new ConversationService(model, speech, null).coach({ ...demo, audioBase64: 'audio' });

    expect(model.transcribeAudio).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'server-key' }));
    expect(model.generateStructured).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'server-key' }));
  });
});
