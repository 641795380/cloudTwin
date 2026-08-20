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
  completedObjectiveIndexes: number[];
  objectiveEvidence: Array<{ objectiveIndex: number; evidence: string }>;
  primaryIssue?: string;
  coachTip?: string;
  suggestedExpression?: string;
  corrections: LanguageCorrection[];
  vocabularySuggestions: Array<{ original: string; suggestion: string; context: string }>;
  pronunciationTips: Array<{ word: string; tip: string }>;
}
export interface ChallengeTurnResponse {
  userTranscript: string; customerText: string; audioBase64: string;
  coverageSignals: string[]; shouldEvaluate: boolean;
}
export type TrainingResultStatus = 'PASSED' | 'REVIEW_RECOMMENDED' | 'NEEDS_IMPROVEMENT';
export type EvaluationStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export interface EvaluationResult {
  overallScore: number;
  jobCapability: {
    taskCompletion: number;
    professionalAccuracy: number;
    customerHandling: number;
  };
  language: {
    professionalVocabulary: number;
    fluency: number;
    grammar: number;
  };
  strengths: string[];
  improvements: string[];
  missedKeyPoints: string[];
  betterExpressions: Array<{ original: string; improved: string; explanation: string }>;
  summary: string;
  progressSummary?: string;
  nextTrainingFocus?: string[];
  comparison?: {
    previousSessionId: string;
    previousOverallScore: number;
    overallScoreChange: number;
    dimensions: {
      taskCompletion: number;
      professionalAccuracy: number;
      customerHandling: number;
      professionalVocabulary: number;
      fluency: number;
      grammar: number;
    };
  };
}
export interface EvaluationResponse { evaluation: EvaluationResult; overallScore: number; resultStatus: TrainingResultStatus; evaluationStatus: 'COMPLETED'; }
export interface CloudTwinConversationTurn { role: 'user' | 'assistant'; text: string; }
export interface TrainingSessionResult {
  sessionId: string;
  userId?: string;
  missionId: string;
  moduleId: string;
  startedAt: string;
  completedAt: string;
  conversation: Array<{ role: 'customer' | 'user'; text: string; timestamp?: string }>;
  evaluation: EvaluationResult | null;
  overallScore: number | null;
  resultStatus: TrainingResultStatus | null;
  evaluationStatus: EvaluationStatus;
  evaluationError?: string;
}
export type ModuleAttempt = TrainingSessionResult;
export interface TrainingPlanNotice { missionId: string; message: string; createdAt: string; }
export interface CloudTwinStoreV2 {
  version: 2;
  profile: EmployeeProfile;
  missions: Mission[];
  modules: TrainingModule[];
  pendingDraft: MissionDraft | null;
  attempts: TrainingSessionResult[];
  planNotices: TrainingPlanNotice[];
}
