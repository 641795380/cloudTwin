import { ChallengeEvaluation, MissionDraft, TrainingPlanResponse } from '@language-tutor/shared-types';

const str = (v: unknown, fallback = '') => typeof v === 'string' ? v.trim() : fallback;
const nullable = (v: unknown) => str(v) || null;
const strings = (v: unknown) => Array.isArray(v) ? v.map(x => str(x)).filter(Boolean) : [];

export function normalizeMissionDraft(value: unknown, rawRequirement: string): MissionDraft {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    title: str(v.title, '未命名 Mission'), deadline: nullable(v.deadline), userRole: str(v.userRole),
    meetingType: str(v.meetingType), customerCompany: nullable(v.customerCompany),
    customerRegion: nullable(v.customerRegion), customerIndustry: nullable(v.customerIndustry),
    customerRole: nullable(v.customerRole), products: strings(v.products), topics: strings(v.topics), rawRequirement,
  };
}

export function normalizeTrainingPlan(value: unknown): TrainingPlanResponse {
  const raw = (value as { modules?: unknown })?.modules;
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('Training plan must contain modules.');
  const modules = raw.map((item, index) => {
    const v = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const kind = index === raw.length - 1 || v.kind === 'full-simulation' ? 'full-simulation' as const : 'standard' as const;
    const priority = ['normal','recommended','high'].includes(str(v.priority)) ? str(v.priority) as 'normal'|'recommended'|'high' : 'normal';
    const learningObjectives = strings(v.learningObjectives), keyPoints = strings(v.keyPoints);
    if (!str(v.title) || !learningObjectives.length || !keyPoints.length) throw new Error(`Invalid training module at index ${index}.`);
    return { title: str(v.title), description: str(v.description), estimatedMinutes: Math.max(5, Number(v.estimatedMinutes) || 10), priority, learningObjectives, keyPoints, order: index + 1, kind };
  });
  modules[modules.length - 1].kind = 'full-simulation';
  return { modules };
}

const score=(v:unknown)=>Math.max(0,Math.min(100,Number(v)||0));
export function normalizeEvaluation(value:unknown):ChallengeEvaluation{const v=(value&&typeof value==='object'?value:{}) as Record<string,any>;return {taskCompletion:score(v.taskCompletion),professionalAccuracy:score(v.professionalAccuracy),professionalVocabulary:score(v.professionalVocabulary),fluency:score(v.fluency),grammar:score(v.grammar),customerHandling:score(v.customerHandling),keyPoints:{covered:strings(v.keyPoints?.covered),missing:strings(v.keyPoints?.missing)},strengths:strings(v.strengths),improvements:strings(v.improvements),betterExpressions:Array.isArray(v.betterExpressions)?v.betterExpressions.map((x:any)=>({original:str(x?.original),better:str(x?.better),reason:str(x?.reason)})).filter((x:any)=>x.better):[]};}
