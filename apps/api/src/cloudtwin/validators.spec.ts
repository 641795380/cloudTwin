import { normalizeEvaluation, normalizeMissionDraft, normalizeTrainingPlan } from './validators';

describe('CloudTwin response validators', () => {
  it('normalizes unknown mission fields without inventing facts', () => {
    expect(normalizeMissionDraft({ title: 'ECS Meeting', products: ['ECS'], customerCompany: '' }, 'raw')).toEqual(expect.objectContaining({ title: 'ECS Meeting', customerCompany: null, customerRegion: null, products: ['ECS'], topics: [], rawRequirement: 'raw' }));
  });
  it('normalizes module order and enforces final simulation', () => {
    const result=normalizeTrainingPlan({modules:[{title:'Opening',learningObjectives:['Open'],keyPoints:['Greeting']},{title:'Final',learningObjectives:['Integrate'],keyPoints:['All']} ]});
    expect(result.modules[0]).toEqual(expect.objectContaining({order:1,priority:'normal',kind:'standard'}));
    expect(result.modules[1].kind).toBe('full-simulation');
  });
  it('rejects plans without usable modules', () => expect(()=>normalizeTrainingPlan({modules:[]})).toThrow('must contain modules'));
  it('clamps evaluation scores and normalizes evidence arrays',()=>{const result=normalizeEvaluation({taskCompletion:120,professionalAccuracy:80,professionalVocabulary:70,keyPoints:{covered:['a']}});expect(result.taskCompletion).toBe(100);expect(result.keyPoints).toEqual({covered:['a'],missing:[]});expect(result.strengths).toEqual([])});
});
