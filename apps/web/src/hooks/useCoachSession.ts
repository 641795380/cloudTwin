'use client';
import { useMemo, useState } from 'react';
import type { CoachTurnResponse, TrainingModule } from '@language-tutor/shared-types';
import { buildCoachDefinition, coachEvaluationFromResponse, CoachEvaluation, CoachStage, openingCoachDefinition } from '@/lib/cloudtwin/coach-definition';
import { passedCoachAttempt } from '@/lib/cloudtwin/coach-rules';

export function useCoachSession(module?: TrainingModule) {
  const definition = useMemo(() => module ? buildCoachDefinition(module) : openingCoachDefinition, [module]);
  const [stage, setStage] = useState<CoachStage>('learn');
  const [evaluation, setEvaluation] = useState<CoachEvaluation | null>(null);
  const [attempts, setAttempts] = useState(0);

  const showDemo = () => setStage('demo');
  const startTry = () => setStage('try');
  const submitAttempt = (response: CoachTurnResponse) => {
    const nextAttempts = attempts + 1;
    const nextEvaluation = coachEvaluationFromResponse(response, definition.checklist);
    setAttempts(nextAttempts);
    setEvaluation(nextEvaluation);
    setStage('feedback');
  };
  // Reaching the checklist threshold unlocks Challenge, but never ends practice.
  // The learner decides when to leave Coach instead of being locked out automatically.
  const continueAfterFeedback = () => setStage('retry');
  const retry = () => setStage('retry');
  const readyForChallenge = Boolean(evaluation && passedCoachAttempt(evaluation));

  return { stage, evaluation, attempts, definition, checklist: evaluation?.checklist || definition.checklist, readyForChallenge, showDemo, startTry, submitAttempt, continueAfterFeedback, retry };
}
