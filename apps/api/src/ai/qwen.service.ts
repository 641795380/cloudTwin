import { Injectable } from '@nestjs/common';
import {
  AiAudioModelRequest,
  AiModelProvider,
  AiModelRequest,
  AiProviderError,
} from './ai-model.provider';

@Injectable()
export class QwenService implements AiModelProvider {
  private readonly endpoint =
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
  private readonly defaultModel = 'qwen-audio-turbo';

  async generateText(request: AiModelRequest): Promise<string> {
    return this.requestText(request);
  }

  async generateStructured<T>(request: AiModelRequest): Promise<T> {
    const text = await this.requestText(request);
    return this.parseStructured<T>(text);
  }

  async generateWithAudio<T>(request: AiAudioModelRequest): Promise<T> {
    const text = await this.requestText(request);
    return this.parseStructured<T>(text);
  }

  private async requestText(
    request: AiModelRequest | AiAudioModelRequest,
  ): Promise<string> {
    const messages: Array<Record<string, unknown>> = [
      {
        role: 'system',
        content: [{ text: request.systemInstruction }],
      },
      ...(request.history ?? []).map((turn) => ({
        role: turn.role,
        content: [{ text: turn.text }],
      })),
    ];

    const content: Array<Record<string, string>> = [];
    if ('audioBase64' in request && request.audioBase64) {
      content.push({ audio: `data:;base64,${request.audioBase64}` });
    }
    content.push({ text: request.prompt });
    messages.push({ role: 'user', content });

    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${request.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.model ?? this.defaultModel,
          input: { messages },
          parameters: { result_format: 'message' },
        }),
      });
    } catch (error) {
      throw new AiProviderError(
        'upstream',
        `Qwen request failed: ${(error as Error).message || error}`,
      );
    }

    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || payload.code) {
      throw this.normalizeProviderError(response.status, payload.message);
    }

    const text = payload.output?.choices?.[0]?.message?.content?.[0]?.text;
    if (!text) {
      throw new AiProviderError(
        'invalid_response',
        'Qwen returned an empty response.',
        response.status,
      );
    }
    return text;
  }

  private parseStructured<T>(text: string): T {
    const jsonText = text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');

    try {
      return JSON.parse(jsonText) as T;
    } catch (error) {
      throw new AiProviderError(
        'invalid_response',
        `Qwen returned invalid JSON: ${(error as Error).message || error}`,
      );
    }
  }

  private normalizeProviderError(status: number, message?: string): AiProviderError {
    if (status === 401 || status === 403) {
      return new AiProviderError(
        'authentication',
        message || 'Qwen authentication failed.',
        status,
      );
    }
    if (status === 429) {
      return new AiProviderError(
        'rate_limit',
        message || 'Qwen rate limit exceeded.',
        status,
      );
    }
    return new AiProviderError(
      'upstream',
      message || `Qwen API returned ${status}`,
      status,
    );
  }
}
