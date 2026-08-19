import { CloudTwinStoreV1, Mission, MissionDraft, TrainingModule } from '@language-tutor/shared-types';
import { demoStore } from './fixtures';

const KEY = 'cloudtwin-store-v1';
const cloneDemo = (): CloudTwinStoreV1 => JSON.parse(JSON.stringify(demoStore));

export function readCloudTwinStore(): CloudTwinStoreV1 {
  if (typeof window === 'undefined') return cloneDemo();
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (parsed?.version === 1 && Array.isArray(parsed.missions) && Array.isArray(parsed.modules)) return { ...parsed, attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [] };
  } catch { /* reset corrupt local data */ }
  const initial = cloneDemo();
  localStorage.setItem(KEY, JSON.stringify(initial));
  return initial;
}

export function writeCloudTwinStore(store: CloudTwinStoreV1) {
  localStorage.setItem(KEY, JSON.stringify(store));
  window.dispatchEvent(new Event('cloudtwin-store-change'));
}
export function saveDraft(draft: MissionDraft | null) { const s = readCloudTwinStore(); writeCloudTwinStore({ ...s, pendingDraft: draft }); }
export function saveMissionPlan(mission: Mission, modules: TrainingModule[]) {
  const s = readCloudTwinStore();
  writeCloudTwinStore({ ...s, pendingDraft: null, missions: [mission, ...s.missions.filter(x => x.id !== mission.id)], modules: [...modules, ...s.modules.filter(x => x.missionId !== mission.id)] });
}
export function readiness(modules: TrainingModule[]) { return modules.length ? Math.round(modules.filter(m => m.status === 'passed').length / modules.length * 100) : 0; }
