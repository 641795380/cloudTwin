import type { CoachTurnResponse, TrainingModule } from '@language-tutor/shared-types';

export type CoachStage = 'learn' | 'demo' | 'try' | 'feedback' | 'retry' | 'passed';

export interface CoachChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface CoachEvaluation {
  taskScore: number;
  checklist: CoachChecklistItem[];
  primaryIssue?: string;
  coachTip?: string;
  suggestedExpression?: string;
  readyForChallenge: boolean;
}

export interface CoachDefinition {
  title: string;
  objective: string;
  structure: string[];
  demo: Array<{ label: string; text: string }>;
  checklist: CoachChecklistItem[];
}

export const openingChecklist: CoachChecklistItem[] = [
  { id: 'identity', label: '身份介绍', completed: false },
  { id: 'role', label: '职责定位', completed: false },
  { id: 'purpose', label: '会议目的', completed: false },
  { id: 'transition', label: '客户转接', completed: false },
];

export const openingCoachDefinition: CoachDefinition = {
  title: '专业会议开场',
  objective: '在客户会议开场时，用 30–60 秒完成专业、客户导向的自我介绍。',
  structure: ['问候', '角色', '目的', '转接'],
  demo: [
    { label: '身份介绍', text: "Hi, I’m Alex from Alibaba Cloud." },
    { label: '职责定位', text: 'I mainly work with financial services customers on cloud and AI solutions.' },
    { label: '会议目的', text: 'Today I’d like to understand more about your current AI initiatives and see where we might be able to help.' },
    { label: '客户转接', text: 'Maybe we can start with your priorities for this year?' },
  ],
  checklist: openingChecklist,
};

export function buildCoachDefinition(module: TrainingModule): CoachDefinition {
  const objectives = module.learningObjectives.filter(Boolean);
  const keyPoints = module.keyPoints.filter(Boolean);
  const checklistLabels = objectives.length ? objectives : keyPoints.length ? keyPoints : [module.title];
  const structure = (keyPoints.length ? keyPoints : checklistLabels).slice(0, 4);
  const demoSource = keyPoints.length ? keyPoints : checklistLabels;

  return {
    title: module.title,
    objective: module.description || `掌握“${module.title}”所需的英文表达与业务要点。`,
    structure,
    demo: demoSource.slice(0, 4).map((text, index) => ({
      label: objectives[index] || `要点 ${index + 1}`,
      text,
    })),
    checklist: checklistLabels.map((label, index) => ({ id: `objective-${index + 1}`, label, completed: false })),
  };
}

export function coachEvaluationFromResponse(response: CoachTurnResponse, checklist: CoachChecklistItem[]): CoachEvaluation {
  const completedIndexes = new Set(response.completedObjectiveIndexes.filter(index => Number.isInteger(index) && index >= 0 && index < checklist.length));
  const evaluatedChecklist = checklist.map((item, index) => ({ ...item, completed: completedIndexes.has(index) }));
  const completed = evaluatedChecklist.filter(item => item.completed).length;
  const taskScore = evaluatedChecklist.length ? Math.round(completed / evaluatedChecklist.length * 100) : 0;
  const firstMissing = evaluatedChecklist.find(item => !item.completed)?.label;
  return {
    taskScore,
    checklist: evaluatedChecklist,
    primaryIssue: response.primaryIssue || (firstMissing ? `需要补充：${firstMissing}` : undefined),
    coachTip: response.coachTip,
    suggestedExpression: response.suggestedExpression,
    readyForChallenge: taskScore >= 80 && evaluatedChecklist.length > 0 && completed === evaluatedChecklist.length,
  };
}

export const mockCoachEvaluation = (attempt: number, checklist: CoachChecklistItem[] = openingChecklist): CoachEvaluation => attempt > 1 ? {
  taskScore: 90,
  checklist: checklist.map(item => ({ ...item, completed: true })),
  coachTip: '结构完整，表达已经能够自然地转向客户。',
  readyForChallenge: true,
} : {
  taskScore: 75,
  checklist: checklist.map((item, index) => ({ ...item, completed: index < checklist.length - 1 })),
  primaryIssue: `需要补充：${checklist.at(-1)?.label || '本模块关键能力点'}`,
  coachTip: '保留已经表达清楚的部分，下一轮重点补全尚未覆盖的目标。',
  suggestedExpression: checklist.at(-1)?.label,
  readyForChallenge: false,
};
