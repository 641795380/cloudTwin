export type ModuleStatus = 'locked' | 'available' | 'learning' | 'passed' | 'review';
export type ModulePriority = 'normal' | 'recommended' | 'high';

export interface EmployeeProfile {
  id: string;
  name: string;
  role: string;
  department?: string;
  englishBaseline: string;
  strengths: string[];
  weaknesses: string[];
}

export interface MissionDraft {
  title: string;
  deadline: string | null;
  userRole: string;
  meetingType: string;
  customerCompany: string | null;
  customerRegion: string | null;
  customerIndustry: string | null;
  customerRole: string | null;
  products: string[];
  topics: string[];
  rawRequirement: string;
}

export interface Mission extends MissionDraft {
  id: string;
  status: 'active' | 'completed';
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingModule {
  id: string;
  missionId: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  status: ModuleStatus;
  priority: ModulePriority;
  learningObjectives: string[];
  keyPoints: string[];
  order: number;
  kind: 'standard' | 'full-simulation';
}

export interface TrainingPlanResponse { modules: Omit<TrainingModule, 'id' | 'missionId' | 'status'>[]; }
export interface CloudTwinStoreV1 {
  version: 1;
  profile: EmployeeProfile;
  missions: Mission[];
  modules: TrainingModule[];
  pendingDraft: MissionDraft | null;
}
