import { CloudTwinHeader } from '@/components/cloudtwin/CloudTwinHeader';
import { TrainingPlanContainer } from '@/components/training/TrainingPlanContainer';
export default async function MissionPage({params}:{params:Promise<{missionId:string}>}){const {missionId}=await params;return <div className="min-h-screen"><CloudTwinHeader/><TrainingPlanContainer missionId={missionId}/></div>}
