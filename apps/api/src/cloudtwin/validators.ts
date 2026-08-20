import { EvaluationResult, MissionDraft, TrainingPlanResponse, TrainingResultStatus } from '@language-tutor/shared-types';

const str = (v: unknown, fallback = '') => typeof v === 'string' ? v.trim() : fallback;
const nullable = (v: unknown) => str(v) || null;
const strings = (v: unknown) => Array.isArray(v) ? v.map(x => str(x)).filter(Boolean) : [];

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function normalizeDeadline(value: unknown, now = new Date()): string | null {
  const input = str(value);
  if (!input) return null;
  const absolute = input.match(/^(\d{4})[-年/.](\d{1,2})[-月/.](\d{1,2})日?$/);
  if (absolute) return `${absolute[1]}-${absolute[2].padStart(2, '0')}-${absolute[3].padStart(2, '0')}`;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const relativeDays: Record<string, number> = { 今天: 0, 今日: 0, 明天: 1, 明日: 1, 后天: 2 };
  if (input in relativeDays) { date.setDate(date.getDate() + relativeDays[input]); return isoDate(date); }
  const weekdays: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };
  const nextWeek = input.match(/^下周([一二三四五六日天])$/);
  if (nextWeek) { date.setDate(date.getDate() + (7 - date.getDay()) + weekdays[nextWeek[1]]); return isoDate(date); }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : isoDate(parsed);
}

export function normalizeMissionDraft(value: unknown, rawRequirement: string): MissionDraft {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const deadlineMention = rawRequirement.match(/\d{4}[年\-/.]\d{1,2}[月\-/.]\d{1,2}日?|下周[一二三四五六日天]|今天|今日|明天|明日|后天/)?.[0];
  return {
    title: str(v.title, '未命名 Mission'), deadline: normalizeDeadline(v.deadline) ?? normalizeDeadline(deadlineMention), userRole: str(v.userRole),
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
    const title = str(v.title, `训练模块 ${index + 1}`);
    const description = str(v.description, `围绕“${title}”完成岗位英语能力训练。`);
    const learningObjectives = strings(v.learningObjectives);
    const keyPoints = strings(v.keyPoints);
    return { title, description, estimatedMinutes: Math.max(5, Number(v.estimatedMinutes) || 10), priority, learningObjectives: learningObjectives.length ? learningObjectives : [`能够完成${title}相关沟通`], keyPoints: keyPoints.length ? keyPoints : [title], order: index + 1, kind };
  });
  modules[modules.length - 1].kind = 'full-simulation';
  return { modules };
}

const requiredScore = (value: unknown, field: string) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new Error(`Invalid evaluation score: ${field}`);
  }
  return value;
};

export function resultStatusFor(overallScore: number): TrainingResultStatus {
  return overallScore >= 80 ? 'PASSED' : overallScore >= 60 ? 'REVIEW_RECOMMENDED' : 'NEEDS_IMPROVEMENT';
}

export function normalizeEvaluation(value: unknown): EvaluationResult {
  if (!value || typeof value !== 'object') throw new Error('Invalid evaluation response');
  const v = value as Record<string, any>;
  const job = v.jobCapability as Record<string, unknown> | undefined;
  const language = v.language as Record<string, unknown> | undefined;
  const taskCompletion = requiredScore(job?.taskCompletion, 'jobCapability.taskCompletion');
  const professionalAccuracy = requiredScore(job?.professionalAccuracy, 'jobCapability.professionalAccuracy');
  const customerHandling = requiredScore(job?.customerHandling, 'jobCapability.customerHandling');
  const professionalVocabulary = requiredScore(language?.professionalVocabulary, 'language.professionalVocabulary');
  const fluency = requiredScore(language?.fluency, 'language.fluency');
  const grammar = requiredScore(language?.grammar, 'language.grammar');
  const overallScore = Math.round(taskCompletion * 0.25 + professionalAccuracy * 0.25 + customerHandling * 0.2 + professionalVocabulary * 0.1 + fluency * 0.1 + grammar * 0.1);
  return {
    overallScore,
    jobCapability: { taskCompletion, professionalAccuracy, customerHandling },
    language: { professionalVocabulary, fluency, grammar },
    strengths: strings(v.strengths),
    improvements: strings(v.improvements),
    missedKeyPoints: strings(v.missedKeyPoints),
    betterExpressions: Array.isArray(v.betterExpressions) ? v.betterExpressions.map((item: any) => ({ original: str(item?.original), improved: str(item?.improved), explanation: str(item?.explanation) })).filter((item: any) => item.improved) : [],
    summary: str(v.summary),
    progressSummary: str(v.progressSummary),
    nextTrainingFocus: strings(v.nextTrainingFocus),
  };
}
