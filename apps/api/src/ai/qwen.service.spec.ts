import { AiProviderError } from './ai-model.provider';
import { QwenService } from './qwen.service';

describe('QwenService', () => {
  const service = new QwenService();
  const request = {
    apiKey: 'test-key',
    systemInstruction: 'Return JSON.',
    prompt: 'Hello',
  };

  const qwenResponse = (text: string) => ({
    output: { choices: [{ message: { content: [{ text }] } }] },
  });

  beforeEach(() => jest.restoreAllMocks());

  it.each([
    ['plain JSON', '{"ok":true}'],
    ['markdown JSON fence', '```json\n{"ok":true}\n```'],
  ])('parses %s', async (_label, text) => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(qwenResponse(text)), { status: 200 }),
    );
    await expect(service.generateStructured(request)).resolves.toEqual({ ok: true });
  });

  it('passes audio as a base64 data URL', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(qwenResponse('{}')), { status: 200 }),
    );
    await service.generateWithAudio({ ...request, audioBase64: 'abc123' });
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body.input.messages.at(-1).content[0]).toEqual({
      audio: 'data:;base64,abc123',
    });
  });

  it('rejects an empty response', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ output: { choices: [] } }), { status: 200 }),
    );
    await expect(service.generateText(request)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('rejects invalid JSON', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(qwenResponse('not-json')), { status: 200 }),
    );
    await expect(service.generateStructured(request)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it.each([
    [401, 'authentication'],
    [429, 'rate_limit'],
    [500, 'upstream'],
  ])('normalizes HTTP %s errors', async (status, code) => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'provider error' }), { status }),
    );
    await expect(service.generateText(request)).rejects.toEqual(
      expect.objectContaining<Partial<AiProviderError>>({ code, status }),
    );
  });
});
