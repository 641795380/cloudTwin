import { CoachEvaluation } from './coach-definition';

export function passedCoachAttempt(evaluation: CoachEvaluation) {
  return evaluation.taskScore >= 80 && evaluation.checklist.length > 0 && evaluation.checklist.every(item => item.completed);
}
