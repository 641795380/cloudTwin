'use client';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';
import { CoachSessionContainer } from '@/components/coach/CoachSessionContainer';
import { ChallengeSessionContainer } from '@/components/challenge/ChallengeSessionContainer';
export function ModuleSessionLoader({missionId,moduleId,mode}:{missionId:string;moduleId:string;mode:'coach'|'challenge'}){const{store}=useCloudTwinStore();if(!store)return <p className="p-10 text-center">正在加载…</p>;const mission=store.missions.find(m=>m.id===missionId);const module=store.modules.find(m=>m.id===moduleId&&m.missionId===missionId);if(!mission||!module)return <p className="p-10 text-center">Mission 或 Module 不存在。</p>;return mode==='coach'?<CoachSessionContainer mission={mission} module={module}/>:<ChallengeSessionContainer mission={mission} module={module}/>}
