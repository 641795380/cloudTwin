import { Injectable } from '@nestjs/common';
import { AiAudioModelRequest, AiModelProvider, AiModelRequest, AiModelTask, AiProviderError } from './ai-model.provider';

@Injectable()
export class QwenService implements AiModelProvider {
  private readonly audioEndpoint = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
  private readonly textEndpoint = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
  async generateText(request: AiModelRequest) { return this.requestTextModel(request, false); }
  async generateStructured<T>(request: AiModelRequest) { return this.parseStructured<T>(await this.requestTextModel(request, true)); }
  async generateWithAudio<T>(request: AiAudioModelRequest) { return this.parseStructured<T>(await this.requestAudioModel(request)); }
  async transcribeAudio(request: AiAudioModelRequest) { return this.requestAudioModel(request); }

  private modelFor(task?: AiModelTask, explicit?: string) {
    if (explicit) return explicit;
    const configured: Partial<Record<AiModelTask, string | undefined>> = {
      'mission-analysis': process.env.QWEN_MODEL_MISSION, 'training-plan': process.env.QWEN_MODEL_PLAN,
      evaluation: process.env.QWEN_MODEL_EVALUATION, 'coach-audio': process.env.QWEN_MODEL_AUDIO,
      'challenge-audio': process.env.QWEN_MODEL_AUDIO,
    };
    return configured[task || 'legacy'] || (task?.endsWith('-audio') ? 'qwen-audio-turbo' : process.env.QWEN_MODEL_TEXT || 'qwen3-8b');
  }
  private messages(request: AiModelRequest) { return [{ role: 'system', content: request.systemInstruction }, ...(request.history ?? []).map(x => ({ role: x.role, content: x.text })), { role: 'user', content: request.prompt }]; }

  private async requestTextModel(request: AiModelRequest, structured: boolean) {
    const response = await this.fetchProvider(this.textEndpoint, request.apiKey, { model: this.modelFor(request.task, request.model), messages: this.messages(request), enable_thinking: false, ...(structured ? { response_format: { type: 'json_object' } } : {}) });
    const content = response.payload.choices?.[0]?.message?.content;
    const text = typeof content === 'string' ? content : content?.[0]?.text;
    if (!text) throw new AiProviderError('invalid_response', 'Qwen returned an empty response.', response.status);
    return text;
  }
  private async requestAudioModel(request: AiAudioModelRequest) {
    const messages: Array<Record<string, unknown>> = [{ role: 'system', content: [{ text: request.systemInstruction }] }, ...(request.history ?? []).map(x => ({ role: x.role, content: [{ text: x.text }] })), { role: 'user', content: [{ audio: `data:;base64,${request.audioBase64}` }, { text: request.prompt }] }];
    const response = await this.fetchProvider(this.audioEndpoint, request.apiKey, { model: request.model || process.env.QWEN_MODEL_AUDIO || 'qwen-audio-turbo', input: { messages }, parameters: { result_format: 'message' } });
    const blocks = response.payload.output?.choices?.[0]?.message?.content;
    const text = Array.isArray(blocks) ? blocks.map((block: { text?: string }) => block.text || '').join('\n').trim() : '';
    if (!text) throw new AiProviderError('invalid_response', 'Qwen returned an empty response.', response.status);
    return text;
  }
  private async fetchProvider(endpoint: string, apiKey: string, body: unknown) {
    let response: Response;
    try { response = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (error) { throw new AiProviderError('upstream', `Qwen request failed: ${(error as Error).message || error}`); }
    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || payload.code || payload.error) throw this.normalizeProviderError(response.status, payload.error?.message || payload.message);
    return { payload, status: response.status };
  }
  private parseStructured<T>(text: string): T {
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const start = cleaned.indexOf('{');
    let candidate = cleaned;
    if (start >= 0) {
      let depth = 0, inString = false, escaped = false;
      for (let index = start; index < cleaned.length; index += 1) {
        const char = cleaned[index];
        if (escaped) { escaped = false; continue; }
        if (char === '\\' && inString) { escaped = true; continue; }
        if (char === '"') { inString = !inString; continue; }
        if (!inString && char === '{') depth += 1;
        if (!inString && char === '}' && --depth === 0) { candidate = cleaned.slice(start, index + 1); break; }
      }
    }
    try { return JSON.parse(candidate) as T; }
    catch (error) { throw new AiProviderError('invalid_response', `Qwen returned invalid JSON: ${(error as Error).message || error}`); }
  }
  private normalizeProviderError(status: number, message?: string) { if (status === 401 || status === 403) return new AiProviderError('authentication', message || 'Qwen authentication failed.', status); if (status === 429) return new AiProviderError('rate_limit', message || 'Qwen rate limit exceeded.', status); return new AiProviderError('upstream', message || `Qwen API returned ${status}`, status); }
}
