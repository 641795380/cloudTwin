import { CloudTwinStoreV2, ModuleAttempt, TrainingResultStatus } from '@language-tutor/shared-types';
import { readiness, writeCloudTwinStore } from './storage';

export const didPass = (resultStatus: TrainingResultStatus) => resultStatus === 'PASSED';

export function recordAttempt(store: CloudTwinStoreV2, attempt: ModuleAttempt): CloudTwinStoreV2 {
  if (attempt.evaluationStatus !== 'COMPLETED' || !attempt.evaluation) return {...store,attempts:[attempt,...store.attempts]};
  const passed=didPass(attempt.resultStatus!);
  const modules=store.modules.map(m=>m.id===attempt.moduleId?{...m,status:passed?'passed' as const:'review' as const}:m);
  const prioritized:string[]=[];
  if(attempt.evaluation.language.professionalVocabulary<70)modules.forEach(m=>{if(m.missionId===attempt.missionId&&/vocab|expression|pricing/i.test(m.title)){m.priority='recommended';prioritized.push(m.title)}});
  if(attempt.evaluation.jobCapability.customerHandling<70)modules.forEach(m=>{if(m.missionId===attempt.missionId&&/Q&A|objection/i.test(m.title)){m.priority='high';prioritized.push(m.title)}});
  if(passed){const current=modules.find(m=>m.id===attempt.moduleId);const next=modules.filter(m=>m.missionId===attempt.missionId&&m.order>(current?.order||0)).sort((a,b)=>a.order-b.order)[0];if(next&&next.status==='locked')next.status='available';}
  const missionModules=modules.filter(m=>m.missionId===attempt.missionId);
  const progress=readiness(missionModules);
  const missions=store.missions.map(m=>m.id===attempt.missionId?{...m,progress,updatedAt:new Date().toISOString()}:m);
  const notice=prioritized.length?{missionId:attempt.missionId,message:`根据最近表现，已优先安排：${Array.from(new Set(prioritized)).join('、')}`,createdAt:new Date().toISOString()}:null;
  return {...store,modules,missions,attempts:[attempt,...store.attempts],planNotices:notice?[notice,...store.planNotices]:store.planNotices};
}
export function persistAttempt(store: CloudTwinStoreV2, attempt: ModuleAttempt){const next=recordAttempt(store,attempt);writeCloudTwinStore(next);return next;}
