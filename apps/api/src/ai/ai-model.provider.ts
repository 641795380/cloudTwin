export type AiModelMessage = {
  role: 'user' | 'assistant';
  text: string;
};

export type AiModelTask =
  | 'mission-analysis'
  | 'training-plan'
  | 'coach-response'
  | 'challenge-response'
  | 'evaluation'
  | 'coach-audio'
  | 'challenge-audio'
  | 'legacy';

export type AiModelRequest = {
  apiKey: string;
  systemInstruction: string;
  history?: AiModelMessage[];
  prompt: string;
  model?: string;
  task?: AiModelTask;
};

export type AiAudioModelRequest = AiModelRequest & {
  audioBase64: string;
  mimeType?: string;
};

export type AiProviderErrorCode =
  | 'authentication'
  | 'rate_limit'
  | 'invalid_response'
  | 'upstream';

export class AiProviderError extends Error {
  constructor(
    public readonly code: AiProviderErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export interface AiModelProvider {
  generateText(request: AiModelRequest): Promise<string>;
  generateStructured<T>(request: AiModelRequest): Promise<T>;
  generateWithAudio<T>(request: AiAudioModelRequest): Promise<T>;
  transcribeAudio(request: AiAudioModelRequest): Promise<string>;
}

export const AI_MODEL_PROVIDER = Symbol('AI_MODEL_PROVIDER');
