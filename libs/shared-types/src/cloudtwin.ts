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
export interface LanguageCorrection { original: string; corrected: string; explanation: string; }
export interface CoachTurnResponse {
  userTranscript: string; coachText: string; audioBase64: string;
  corrections: LanguageCorrection[];
  vocabularySuggestions: Array<{ original: string; suggestion: string; context: string }>;
  pronunciationTips: Array<{ word: string; tip: string }>;
}
export interface ChallengeTurnResponse {
  userTranscript: string; customerText: string; audioBase64: string;
  coverageSignals: string[]; shouldEvaluate: boolean;
}
export const demoCustomerPersona = {
  role: 'Head of AI Platform',
  industry: 'Financial Services',
  personality: 'professional, direct, slightly skeptical',
  familiarityWithAlibabaCloud: 'medium',
  purchaseIntent: 'low',
  concerns: ['Data Security', 'Migration Risk', 'Cost'],
} as const;
export interface ChallengeEvaluation {
  taskCompletion: number; professionalAccuracy: number; professionalVocabulary: number;
  fluency: number; grammar: number; customerHandling: number;
  keyPoints: { covered: string[]; missing: string[] };
  strengths: string[]; improvements: string[];
  betterExpressions: Array<{ original: string; better: string; reason: string }>;
}
export interface CloudTwinConversationTurn { role: 'user' | 'assistant'; text: string; }
export interface ModuleAttempt {
  id: string; missionId: string; moduleId: string; createdAt: string;
  history: CloudTwinConversationTurn[]; evaluation: ChallengeEvaluation; passed: boolean;
}
export interface TrainingPlanNotice { missionId: string; message: string; createdAt: string; }
export interface CloudTwinStoreV2 {
  version: 2;
  profile: EmployeeProfile;
  missions: Mission[];
  modules: TrainingModule[];
  pendingDraft: MissionDraft | null;
  attempts: ModuleAttempt[];
  planNotices: TrainingPlanNotice[];
}
