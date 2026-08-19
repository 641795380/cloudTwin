import { BadRequestException } from '@nestjs/common';
import { AiModelProvider } from '../ai/ai-model.provider';
import { MissionService } from './mission.service';
import { TrainingService } from './training.service';
import { normalizeDeadline } from './validators';

const model={generateStructured:jest.fn(),generateText:jest.fn(),generateWithAudio:jest.fn(),transcribeAudio:jest.fn()} as jest.Mocked<AiModelProvider>;
describe('CloudTwin AI services',()=>{
  beforeEach(()=>jest.clearAllMocks());
  it('passes the raw bilingual requirement to the parser and preserves it',async()=>{model.generateStructured.mockResolvedValue({title:'Indonesia ECS',products:['ECS']});const result=await new MissionService(model).analyze('下周开 ECS 会议','sk-test');expect(result.rawRequirement).toBe('下周开 ECS 会议');expect(model.generateStructured).toHaveBeenCalledWith(expect.objectContaining({apiKey:'sk-test',prompt:expect.stringContaining('下周开 ECS 会议')}));});
  it('requires an API key',async()=>expect(new MissionService(model).analyze('task')).rejects.toBeInstanceOf(BadRequestException));
  it('returns a validated training plan',async()=>{model.generateStructured.mockResolvedValue({modules:[{title:'Opening',learningObjectives:['Introduce'],keyPoints:['Greeting']} ]});const plan=await new TrainingService(model).plan({title:'M',deadline:null,userRole:'SA',meetingType:'Meeting',customerCompany:null,customerRegion:null,customerIndustry:null,customerRole:null,products:[],topics:[],rawRequirement:'x'},{id:'p',name:'Alex',role:'SA',englishBaseline:'B1',strengths:[],weaknesses:[]},'sk');expect(plan.modules[0].kind).toBe('full-simulation');});
  it('normalizes Chinese relative deadlines for the date input',()=>{expect(normalizeDeadline('下周三',new Date(2026,7,19))).toBe('2026-08-26');expect(normalizeDeadline('2026年9月2日')).toBe('2026-09-02');});
  it('fills recoverable module fields instead of returning a 500',async()=>{model.generateStructured.mockResolvedValue({modules:[{title:'Discovery'}]});const plan=await new TrainingService(model).plan({title:'M',deadline:null,userRole:'SA',meetingType:'Meeting',customerCompany:null,customerRegion:null,customerIndustry:null,customerRole:null,products:[],topics:[],rawRequirement:'x'},{id:'p',name:'Alex',role:'SA',englishBaseline:'B1',strengths:[],weaknesses:[]},'sk');expect(plan.modules[0].keyPoints).toEqual(['Discovery']);});
});
