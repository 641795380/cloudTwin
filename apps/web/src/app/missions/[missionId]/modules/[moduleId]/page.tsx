import { CloudTwinHeader } from '@/components/cloudtwin/CloudTwinHeader';
import { ModuleDetailContainer } from '@/components/training/ModuleDetailContainer';
export default async function ModulePage({params}:{params:Promise<{missionId:string;moduleId:string}>}){const {missionId,moduleId}=await params;return <div className="min-h-screen"><CloudTwinHeader/><ModuleDetailContainer missionId={missionId} moduleId={moduleId}/></div>}
