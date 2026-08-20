import { CloudTwinHeader } from '@/components/cloudtwin/CloudTwinHeader';
import { MissionListContainer } from '@/components/missions/MissionListContainer';
export const metadata={title:'我的任务 — CloudTwin',description:'为真实国际业务场景进行任务式语言训练。'};
export default function HomePage(){return <div className="min-h-full"><div className="bg-mesh" aria-hidden="true"/><CloudTwinHeader/><main><MissionListContainer/></main></div>}
