import { ChallengeEvaluation, CloudTwinStoreV1, ModuleAttempt } from '@language-tutor/shared-types';
import { readiness, writeCloudTwinStore } from './storage';

export const didPass = (e: ChallengeEvaluation) => e.taskCompletion >= 80 && e.professionalAccuracy >= 75 && e.professionalVocabulary >= 70;

export function recordAttempt(store: CloudTwinStoreV1, attempt: ModuleAttempt): CloudTwinStoreV1 {
  const modules=store.modules.map(m=>m.id===attempt.moduleId?{...m,status:attempt.passed?'passed' as const:'review' as const}:m);
  if(attempt.passed){const current=modules.find(m=>m.id===attempt.moduleId);const next=modules.filter(m=>m.missionId===attempt.missionId&&m.order>(current?.order||0)).sort((a,b)=>a.order-b.order)[0];if(next&&next.status==='locked')next.status='available';}
  const missionModules=modules.filter(m=>m.missionId===attempt.missionId);
  const progress=readiness(missionModules);
  const missions=store.missions.map(m=>m.id===attempt.missionId?{...m,progress,updatedAt:new Date().toISOString()}:m);
  return {...store,modules,missions,attempts:[attempt,...store.attempts]};
}
export function persistAttempt(store: CloudTwinStoreV1, attempt: ModuleAttempt){const next=recordAttempt(store,attempt);writeCloudTwinStore(next);return next;}
