'use client';
import { useState } from 'react';
import { CoachEvaluation, CoachStage, mockCoachEvaluation, openingChecklist } from '@/lib/cloudtwin/coach-definition';
import { passedCoachAttempt } from '@/lib/cloudtwin/coach-rules';

export function useCoachSession() {
  const [stage, setStage] = useState<CoachStage>('learn');
  const [evaluation, setEvaluation] = useState<CoachEvaluation | null>(null);
  const [attempts, setAttempts] = useState(0);

  const showDemo = () => setStage('demo');
  const startTry = () => setStage('try');
  const submitMockAttempt = () => {
    const nextAttempts = attempts + 1;
    const nextEvaluation = mockCoachEvaluation(nextAttempts);
    setAttempts(nextAttempts);
    setEvaluation(nextEvaluation);
    setStage('feedback');
  };
  // Reaching the checklist threshold unlocks Challenge, but never ends practice.
  // The learner decides when to leave Coach instead of being locked out automatically.
  const continueAfterFeedback = () => setStage('retry');
  const retry = () => setStage('retry');
  const readyForChallenge = Boolean(evaluation && passedCoachAttempt(evaluation));

  return { stage, evaluation, attempts, checklist: evaluation?.checklist || openingChecklist, readyForChallenge, showDemo, startTry, submitMockAttempt, continueAfterFeedback, retry };
}
