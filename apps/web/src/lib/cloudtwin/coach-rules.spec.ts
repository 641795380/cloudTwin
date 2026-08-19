import { mockCoachEvaluation } from './coach-definition';
import { passedCoachAttempt } from './coach-rules';

describe('Coach progression rules', () => {
  it('requires both score 80 and a complete checklist', () => {
    expect(passedCoachAttempt(mockCoachEvaluation(1))).toBe(false);
    expect(passedCoachAttempt(mockCoachEvaluation(2))).toBe(true);
    expect(passedCoachAttempt({ ...mockCoachEvaluation(2), taskScore: 79 })).toBe(false);
  });
});
