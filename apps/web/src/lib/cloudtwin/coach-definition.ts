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

export const openingChecklist: CoachChecklistItem[] = [
  { id: 'identity', label: '身份介绍', completed: false },
  { id: 'role', label: '职责定位', completed: false },
  { id: 'purpose', label: '会议目的', completed: false },
  { id: 'transition', label: '客户转接', completed: false },
];

export const mockCoachEvaluation = (attempt: number): CoachEvaluation => attempt > 1 ? {
  taskScore: 90,
  checklist: openingChecklist.map(item => ({ ...item, completed: true })),
  coachTip: '结构完整，表达已经能够自然地转向客户。',
  readyForChallenge: true,
} : {
  taskScore: 75,
  checklist: openingChecklist.map(item => ({ ...item, completed: item.id !== 'transition' })),
  primaryIssue: '缺少自然的客户话题转接',
  coachTip: '介绍完会议目的后，把问题自然地抛给客户。',
  suggestedExpression: 'Maybe we can start with your priorities for this year?',
  readyForChallenge: false,
};
