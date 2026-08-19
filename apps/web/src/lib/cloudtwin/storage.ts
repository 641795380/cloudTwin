import { CloudTwinStoreV2, Mission, MissionDraft, TrainingModule } from '@language-tutor/shared-types';
import { demoStore } from './fixtures';

const KEY = 'cloudtwin-store-v2';
const LEGACY_KEY = 'cloudtwin-store-v1';
const cloneDemo = (): CloudTwinStoreV2 => JSON.parse(JSON.stringify(demoStore));

export function readCloudTwinStore(): CloudTwinStoreV2 {
  if (typeof window === 'undefined') return cloneDemo();
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY) || 'null');
    if ((parsed?.version === 1 || parsed?.version === 2) && Array.isArray(parsed.missions) && Array.isArray(parsed.modules)) {
      const migrated: CloudTwinStoreV2={...parsed,version:2,attempts:Array.isArray(parsed.attempts)?parsed.attempts:[],planNotices:Array.isArray(parsed.planNotices)?parsed.planNotices:[]};
      localStorage.setItem(KEY,JSON.stringify(migrated));return migrated;
    }
  } catch { /* reset corrupt local data */ }
  const initial = cloneDemo();
  localStorage.setItem(KEY, JSON.stringify(initial));
  return initial;
}

export function writeCloudTwinStore(store: CloudTwinStoreV2) {
  localStorage.setItem(KEY, JSON.stringify(store));
  window.dispatchEvent(new Event('cloudtwin-store-change'));
}
export function resetCloudTwinStore(){const fresh=cloneDemo();writeCloudTwinStore(fresh);return fresh;}
export function saveDraft(draft: MissionDraft | null) { const s = readCloudTwinStore(); writeCloudTwinStore({ ...s, pendingDraft: draft }); }
export function saveMissionPlan(mission: Mission, modules: TrainingModule[]) {
  const s = readCloudTwinStore();
  writeCloudTwinStore({ ...s, pendingDraft: null, missions: [mission, ...s.missions.filter(x => x.id !== mission.id)], modules: [...modules, ...s.modules.filter(x => x.missionId !== mission.id)] });
}
export function readiness(modules: TrainingModule[]) { return modules.length ? Math.round(modules.filter(m => m.status === 'passed').length / modules.length * 100) : 0; }
