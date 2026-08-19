import { HttpException, HttpStatus } from '@nestjs/common';
import { AiProviderError } from '../ai/ai-model.provider';

export function toCloudTwinProviderException(error: unknown): never {
  if (!(error instanceof AiProviderError)) throw error;
  const status = error.code === 'authentication'
    ? HttpStatus.UNAUTHORIZED
    : error.code === 'rate_limit'
      ? HttpStatus.TOO_MANY_REQUESTS
      : HttpStatus.BAD_GATEWAY;
  const message = error.code === 'invalid_response'
    ? 'Qwen 返回的结构无法解析，请重新生成。'
    : error.message;
  throw new HttpException(message, status);
}
