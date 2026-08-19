import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { EmployeeProfile, MissionDraft, TrainingPlanResponse } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { normalizeTrainingPlan } from './validators';

@Injectable()
export class TrainingService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider) {}
  async plan(mission: MissionDraft, profile: EmployeeProfile, apiKey?: string): Promise<TrainingPlanResponse> {
    if (!apiKey) throw new BadRequestException('请先配置 Qwen API Key。');
    const result = await this.model.generateStructured<unknown>({
      apiKey, systemInstruction: 'You create capability-based business English training plans as strict JSON.',
      prompt: `Create about 10 capability modules for this mission. The last module MUST be Full Mission Simulation. Return ONLY JSON {"modules":[{"title":"","description":"","estimatedMinutes":10,"priority":"normal|recommended|high","learningObjectives":[""],"keyPoints":[""],"order":1,"kind":"standard|full-simulation"}]}. Mission: ${JSON.stringify(mission)} Profile: ${JSON.stringify(profile)}`,
    });
    return normalizeTrainingPlan(result);
  }
}
