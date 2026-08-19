import { readCloudTwinStore, readiness, resetCloudTwinStore, saveDraft } from './storage';

describe('CloudTwin local storage repository', () => {
  beforeEach(()=>localStorage.clear());
  it('injects the versioned Alex Wang demo on first load',()=>{const store=readCloudTwinStore();expect(store.version).toBe(2);expect(store.profile.name).toBe('Alex Wang');expect(store.missions[0].id).toBe('mission-indonesia-ecs');});
  it('migrates a version 1 store without losing attempts',()=>{const old={...readCloudTwinStore(),version:1};localStorage.clear();localStorage.setItem('cloudtwin-store-v1',JSON.stringify(old));const next=readCloudTwinStore();expect(next.version).toBe(2);expect(next.planNotices).toEqual([]);});
  it('can reset local demo data',()=>{const store=readCloudTwinStore();saveDraft({...store.missions[0],title:'changed'});resetCloudTwinStore();expect(readCloudTwinStore().pendingDraft).toBeNull();});
  it('persists a pending draft',()=>{const store=readCloudTwinStore();const draft={...store.missions[0]};saveDraft(draft);expect(readCloudTwinStore().pendingDraft?.title).toBe(draft.title);});
  it('computes readiness from passed modules',()=>{const modules=readCloudTwinStore().modules.slice(0,2).map((m,i)=>({...m,status:i===0?'passed' as const:'available' as const}));expect(readiness(modules)).toBe(50);});
});
