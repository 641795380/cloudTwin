import { AiProviderError } from './ai-model.provider';
import { BailianAgentService } from './bailian-agent.service';
import { QwenService } from './qwen.service';

describe('BailianAgentService', () => {
  const qwen = { generateWithAudio: jest.fn(), transcribeAudio: jest.fn() } as unknown as jest.Mocked<QwenService>;
  const service = new BailianAgentService(qwen);
  const request = { apiKey: 'test-key', systemInstruction: 'Return strict JSON.', history: [{ role: 'user' as const, text: 'Earlier message' }], prompt: 'Current task' };
  const originalAppId = process.env.BAILIAN_APP_ID;
  const routedAppIdVariables = [
    'BAILIAN_APP_ID_MISSION',
    'BAILIAN_APP_ID_TRAINING',
    'BAILIAN_APP_ID_COACH',
    'BAILIAN_APP_ID_CHALLENGE',
    'BAILIAN_APP_ID_EVALUATION',
  ] as const;
  const originalRoutedAppIds = Object.fromEntries(routedAppIdVariables.map(name => [name, process.env[name]]));

  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    process.env.BAILIAN_APP_ID = 'test-app-id';
    delete process.env.BAILIAN_API_KEY;
    delete process.env.DASHSCOPE_API_KEY;
    routedAppIdVariables.forEach(name => delete process.env[name]);
  });

  afterAll(() => {
    if (originalAppId) process.env.BAILIAN_APP_ID = originalAppId;
    else delete process.env.BAILIAN_APP_ID;
    routedAppIdVariables.forEach(name => {
      const value = originalRoutedAppIds[name];
      if (value) process.env[name] = value;
      else delete process.env[name];
    });
  });

  it('calls the application completion endpoint and parses structured output', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ output: { text: '```json\n{"ok":true}\n```', session_id: 'session' } }), { status: 200 }));
    await expect(service.generateStructured<{ ok: boolean }>(request)).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/apps/test-app-id/completion');
    const options = fetchMock.mock.calls[0][1] as RequestInit;
    expect((options.headers as Record<string, string>).Authorization).toBe('Bearer test-key');
    const body = JSON.parse(options.body as string);
    expect(body.input.prompt).toMatch(/Return strict JSON[\s\S]*Earlier message[\s\S]*Current task/);
  });

  it('uses a server-side API key when configured', async () => {
    process.env.BAILIAN_API_KEY = 'server-key';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ output: { text: 'answer' } }), { status: 200 }));
    await service.generateText(request);
    expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>).Authorization).toBe('Bearer server-key');
  });

  it.each([
    ['mission-analysis', 'BAILIAN_APP_ID_MISSION', 'mission-app'],
    ['training-plan', 'BAILIAN_APP_ID_TRAINING', 'training-app'],
    ['coach-response', 'BAILIAN_APP_ID_COACH', 'coach-app'],
    ['challenge-response', 'BAILIAN_APP_ID_CHALLENGE', 'challenge-app'],
    ['evaluation', 'BAILIAN_APP_ID_EVALUATION', 'evaluation-app'],
  ] as const)('routes %s requests to %s', async (task, variable, appId) => {
    process.env[variable] = appId;
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ output: { text: 'answer' } }), { status: 200 }));
    await service.generateText({ ...request, task });
    expect(fetchMock.mock.calls[0][0]).toContain(`/api/v1/apps/${appId}/completion`);
  });

  it('uses the coach app for challenge requests when no dedicated challenge app is configured', async () => {
    process.env.BAILIAN_APP_ID_COACH = 'coach-app';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ output: { text: 'answer' } }), { status: 200 }));
    await service.generateText({ ...request, task: 'challenge-response' });
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/apps/coach-app/completion');
  });

  it('keeps audio transcription on Qwen Audio', async () => {
    qwen.transcribeAudio.mockResolvedValue('transcript');
    await expect(service.transcribeAudio({ ...request, audioBase64: 'audio' })).resolves.toBe('transcript');
    expect(qwen.transcribeAudio).toHaveBeenCalledWith(expect.objectContaining({ audioBase64: 'audio' }));
  });

  it.each([[401, 'authentication'], [429, 'rate_limit'], [500, 'upstream']])('normalizes HTTP %s errors', async (status, code) => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ message: 'agent error' }), { status }));
    await expect(service.generateText(request)).rejects.toEqual(expect.objectContaining<Partial<AiProviderError>>({ code, status }));
  });

  it('rejects invalid JSON without inventing a response', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ output: { text: 'not json' } }), { status: 200 }));
    await expect(service.generateStructured(request)).rejects.toMatchObject({ code: 'invalid_response' });
  });
});
