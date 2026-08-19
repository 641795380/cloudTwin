import { normalizeEvaluation, normalizeMissionDraft, normalizeTrainingPlan, resultStatusFor } from './validators';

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
  it('validates all six scores and computes the weighted result',()=>{
    const result=normalizeEvaluation({jobCapability:{taskCompletion:78,professionalAccuracy:72,customerHandling:68},language:{professionalVocabulary:74,fluency:70,grammar:76},strengths:['Clear opening'],improvements:[],missedKeyPoints:['Customer needs'],betterExpressions:[],summary:'Good start'});
    expect(result.overallScore).toBe(73);
    expect(resultStatusFor(result.overallScore)).toBe('REVIEW_RECOMMENDED');
    expect(result.jobCapability.taskCompletion).toBe(78);
  });
  it('rejects missing, non-numeric and out-of-range scores instead of replacing them with zero',()=>{
    expect(()=>normalizeEvaluation({jobCapability:{taskCompletion:78}})).toThrow('professionalAccuracy');
    expect(()=>normalizeEvaluation({jobCapability:{taskCompletion:101,professionalAccuracy:72,customerHandling:68},language:{professionalVocabulary:74,fluency:70,grammar:76}})).toThrow('taskCompletion');
  });
});
