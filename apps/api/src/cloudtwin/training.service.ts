import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { EmployeeProfile, MissionDraft, TrainingPlanResponse } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { normalizeTrainingPlan } from './validators';
import { toCloudTwinProviderException } from './provider-error';

@Injectable()
export class TrainingService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider) {}
  async plan(mission: MissionDraft, profile: EmployeeProfile, apiKey?: string): Promise<TrainingPlanResponse> {
    const key = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || apiKey;
    if (!key) throw new BadRequestException('服务端未配置百炼 API Key。');
    try {
      const result = await this.model.generateStructured<unknown>({
        apiKey: key, task: 'training-plan', systemInstruction: 'You create capability-based business English training plans as strict JSON.',
        prompt: `Create about 10 capability modules for this mission. The last module MUST be Full Mission Simulation. Return ONLY JSON {"modules":[{"title":"","description":"","estimatedMinutes":10,"priority":"normal|recommended|high","learningObjectives":[""],"keyPoints":[""],"order":1,"kind":"standard|full-simulation"}]}. Mission: ${JSON.stringify(mission)} Profile: ${JSON.stringify(profile)}`,
      });
      return normalizeTrainingPlan(result);
    } catch (error) {
      if ((error as Error).name === 'AiProviderError') return toCloudTwinProviderException(error);
      throw new BadRequestException(`训练计划结构无效，请重试：${(error as Error).message}`);
    }
  }
}
