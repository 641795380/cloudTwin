import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { MissionDraft } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { normalizeMissionDraft } from './validators';
import { toCloudTwinProviderException } from './provider-error';

@Injectable()
export class MissionService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider) {}
  async analyze(rawRequirement: string, apiKey?: string): Promise<MissionDraft> {
    const key = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || apiKey;
    if (!key) throw new BadRequestException('服务端未配置百炼 API Key。');
    if (!rawRequirement?.trim()) throw new BadRequestException('请输入工作任务需求。');
    try {
      const result = await this.model.generateStructured<unknown>({
        apiKey: key, task: 'mission-analysis', systemInstruction: 'You parse work requirements into JSON. Never invent missing customer facts; use null or empty arrays. Resolve relative dates against the supplied current date.',
        prompt: `Current date: ${new Date().toISOString().slice(0, 10)}. Parse this Chinese or English work requirement. deadline MUST be YYYY-MM-DD or null; resolve phrases such as 下周三 or next Wednesday. Return ONLY JSON: {"title":"","deadline":null,"userRole":"","meetingType":"","customerCompany":null,"customerRegion":null,"customerIndustry":null,"customerRole":null,"products":[],"topics":[]}\nRequirement: ${rawRequirement}`,
      });
      return normalizeMissionDraft(result, rawRequirement.trim());
    } catch (error) { return toCloudTwinProviderException(error); }
  }
}
