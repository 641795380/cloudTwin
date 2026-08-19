import { readCloudTwinStore, readiness, saveDraft } from './storage';

describe('CloudTwin local storage repository', () => {
  beforeEach(()=>localStorage.clear());
  it('injects the versioned Alex Wang demo on first load',()=>{const store=readCloudTwinStore();expect(store.version).toBe(1);expect(store.profile.name).toBe('Alex Wang');expect(store.missions[0].id).toBe('mission-indonesia-ecs');});
  it('persists a pending draft',()=>{const store=readCloudTwinStore();const draft={...store.missions[0]};saveDraft(draft);expect(readCloudTwinStore().pendingDraft?.title).toBe(draft.title);});
  it('computes readiness from passed modules',()=>{const modules=readCloudTwinStore().modules.slice(0,2).map((m,i)=>({...m,status:i===0?'passed' as const:'available' as const}));expect(readiness(modules)).toBe(50);});
});
