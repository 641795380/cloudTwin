import { Injectable } from '@nestjs/common';
import { AiAudioModelRequest, AiModelProvider, AiModelRequest, AiProviderError } from './ai-model.provider';
import { QwenService } from './qwen.service';

@Injectable()
export class BailianAgentService implements AiModelProvider {
  constructor(private readonly qwen: QwenService) {}

  async generateText(request: AiModelRequest) {
    return this.requestAgent(request);
  }

  async generateStructured<T>(request: AiModelRequest) {
    // 百炼偶发返回截断/不合法的 JSON，解析失败时自动重试，降低"结构无法解析"报错概率
    const maxAttempts = 3;
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return this.parseStructured<T>(await this.requestAgent(request));
      } catch (error) {
        lastError = error;
        const retryable = error instanceof AiProviderError && error.code === 'invalid_response';
        if (!retryable || attempt === maxAttempts) throw error;
      }
    }
    throw lastError;
  }

  generateWithAudio<T>(request: AiAudioModelRequest) {
    return this.qwen.generateWithAudio<T>(this.withServerKey(request));
  }

  transcribeAudio(request: AiAudioModelRequest) {
    return this.qwen.transcribeAudio(this.withServerKey(request));
  }

  private withServerKey<T extends AiModelRequest>(request: T): T {
    return { ...request, apiKey: process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || request.apiKey };
  }

  private async requestAgent(request: AiModelRequest) {
    const appId = this.appIdFor(request.task);
    if (!appId) throw new AiProviderError('invalid_response', `Bailian App ID is not configured for task "${request.task || 'legacy'}".`);
    const apiKey = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || request.apiKey;
    if (!apiKey) throw new AiProviderError('authentication', 'Bailian API Key is required.', 401);
    const conversation = (request.history || []).map(message => `${message.role === 'assistant' ? 'Assistant' : 'User'}: ${message.text}`).join('\n');
    const prompt = [
      `System instructions:\n${request.systemInstruction}`,
      conversation ? `Conversation history:\n${conversation}` : '',
      `Current request:\n${request.prompt}`,
    ].filter(Boolean).join('\n\n');
    const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
    if (process.env.BAILIAN_WORKSPACE_ID) headers['X-DashScope-WorkSpace'] = process.env.BAILIAN_WORKSPACE_ID;
    let response: Response;
    try {
      response = await fetch(`https://dashscope.aliyuncs.com/api/v1/apps/${encodeURIComponent(appId)}/completion`, {
        method: 'POST', headers, body: JSON.stringify({ input: { prompt }, parameters: {}, debug: {} }),
      });
    } catch (error) {
      throw new AiProviderError('upstream', `Bailian Agent request failed: ${(error as Error).message || error}`);
    }
    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || payload.code) throw this.normalizeError(response.status, payload.message || payload.code);
    const text = payload.output?.text;
    if (typeof text !== 'string' || !text.trim()) throw new AiProviderError('invalid_response', 'Bailian Agent returned an empty response.', response.status);
    return text.trim();
  }

  private appIdFor(task?: AiModelRequest['task']) {
    const configured: Partial<Record<NonNullable<AiModelRequest['task']>, string | undefined>> = {
      'mission-analysis': process.env.BAILIAN_APP_ID_MISSION,
      'training-plan': process.env.BAILIAN_APP_ID_TRAINING,
      'coach-response': process.env.BAILIAN_APP_ID_COACH,
      'challenge-response': process.env.BAILIAN_APP_ID_CHALLENGE || process.env.BAILIAN_APP_ID_COACH,
      evaluation: process.env.BAILIAN_APP_ID_EVALUATION,
      'coach-audio': undefined,
      'challenge-audio': undefined,
      legacy: undefined,
    };
    return configured[task || 'legacy'] || process.env.BAILIAN_APP_ID;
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
    catch (error) { throw new AiProviderError('invalid_response', `Bailian Agent returned invalid JSON: ${(error as Error).message || error}`); }
  }

  private normalizeError(status: number, message?: string) {
    if (status === 401 || status === 403) return new AiProviderError('authentication', message || 'Bailian Agent authentication failed.', status);
    if (status === 429) return new AiProviderError('rate_limit', message || 'Bailian Agent rate limit exceeded.', status);
    return new AiProviderError('upstream', message || `Bailian Agent returned ${status}`, status);
  }
}
