import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { MissionDraft } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { normalizeMissionDraft } from './validators';

@Injectable()
export class MissionService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider) {}
  async analyze(rawRequirement: string, apiKey?: string): Promise<MissionDraft> {
    if (!apiKey) throw new BadRequestException('请先配置 Qwen API Key。');
    if (!rawRequirement?.trim()) throw new BadRequestException('请输入工作任务需求。');
    const result = await this.model.generateStructured<unknown>({
      apiKey, systemInstruction: 'You parse work requirements into JSON. Never invent missing customer facts; use null or empty arrays.',
      prompt: `Parse this Chinese or English work requirement. Return ONLY JSON: {"title":"","deadline":null,"userRole":"","meetingType":"","customerCompany":null,"customerRegion":null,"customerIndustry":null,"customerRole":null,"products":[],"topics":[]}\nRequirement: ${rawRequirement}`,
    });
    return normalizeMissionDraft(result, rawRequirement.trim());
  }
}
