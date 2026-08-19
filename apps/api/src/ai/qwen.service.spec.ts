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
  const textResponse = (text: string) => ({ choices: [{ message: { content: text } }] });

  beforeEach(() => jest.restoreAllMocks());

  it.each([
    ['plain JSON', '{"ok":true}'],
    ['markdown JSON fence', '```json\n{"ok":true}\n```'],
    ['JSON surrounded by explanation', 'Here is the result:\n```json\n{"ok":true,"text":"a } brace"}\n```\nDone.'],
  ])('parses %s', async (_label, text) => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(textResponse(text)), { status: 200 }),
    );
    await expect(service.generateStructured(request)).resolves.toEqual(expect.objectContaining({ ok: true }));
  });

  it('routes structured text tasks to qwen3-8b through the text endpoint', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(textResponse('{}')), { status: 200 }));
    await service.generateStructured({ ...request, task: 'mission-analysis' });
    expect(fetchMock.mock.calls[0][0]).toContain('/compatible-mode/v1/chat/completions');
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string).model).toBe('qwen3-8b');
  });

  it('passes audio as a base64 data URL', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(qwenResponse('{}')), { status: 200 }),
    );
    await service.generateWithAudio({ ...request, audioBase64: 'abc123' });
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(fetchMock.mock.calls[0][0]).toContain('/multimodal-generation/generation');
    expect(body.model).toBe('qwen-audio-turbo');
    expect(body.input.messages.at(-1).content[0]).toEqual({
      audio: 'data:;base64,abc123',
    });
  });

  it('returns a plain transcript without trying to parse JSON', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(qwenResponse('Hello customer')), { status: 200 }));
    await expect(service.transcribeAudio({ ...request, audioBase64: 'abc123' })).resolves.toBe('Hello customer');
  });

  it('rejects an empty response', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
    );
    await expect(service.generateText(request)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('rejects invalid JSON', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(textResponse('not-json')), { status: 200 }),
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
