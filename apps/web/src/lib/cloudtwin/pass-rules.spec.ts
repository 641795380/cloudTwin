import { EvaluationResult, ModuleAttempt } from '@language-tutor/shared-types';
import { demoStore } from './fixtures';
import { didPass, recordAttempt } from './pass-rules';

const evaluation: EvaluationResult = {
  overallScore: 82,
  jobCapability: { taskCompletion: 85, professionalAccuracy: 82, customerHandling: 80 },
  language: { professionalVocabulary: 80, fluency: 78, grammar: 76 },
  strengths: [], improvements: [], missedKeyPoints: [], betterExpressions: [], summary: '',
};
const attempt = (overrides: Partial<ModuleAttempt> = {}): ModuleAttempt => ({
  sessionId: 'a', userId: 'alex', missionId: demoStore.missions[0].id, moduleId: demoStore.modules[0].id,
  startedAt: '2026-08-19T00:00:00.000Z', completedAt: '2026-08-19T00:10:00.000Z', conversation: [],
  evaluation, overallScore: evaluation.overallScore, resultStatus: 'PASSED', evaluationStatus: 'COMPLETED', ...overrides,
});

describe('Phase 2 and 3 program rules',()=>{
  it('uses the backend-computed result status',()=>{expect(didPass('PASSED')).toBe(true);expect(didPass('REVIEW_RECOMMENDED')).toBe(false)});
  it('passes a module, unlocks next, and recomputes readiness',()=>{const next=recordAttempt(JSON.parse(JSON.stringify(demoStore)),attempt());expect(next.modules[0].status).toBe('passed');expect(next.modules[1].status).toBe('available');expect(next.missions[0].progress).toBe(10)});
  it('marks a non-passing module for review without unlocking next',()=>{const failed={...evaluation,overallScore:55};const next=recordAttempt(JSON.parse(JSON.stringify(demoStore)),attempt({evaluation:failed,overallScore:55,resultStatus:'NEEDS_IMPROVEMENT'}));expect(next.modules[0].status).toBe('review');expect(next.modules[1].status).toBe('locked')});
  it('prioritizes relevant practice and creates a visible plan notice',()=>{const store=JSON.parse(JSON.stringify(demoStore));store.modules[1].title='Pricing Expressions';const weak={...evaluation,language:{...evaluation.language,professionalVocabulary:40},overallScore:70};const next=recordAttempt(store,attempt({sessionId:'weak-vocab',evaluation:weak,overallScore:70,resultStatus:'REVIEW_RECOMMENDED'}));expect(next.modules[1].priority).toBe('recommended');expect(next.planNotices[0].message).toContain('Pricing Expressions')});
  it('stores an evaluation failure without changing module progress',()=>{const next=recordAttempt(JSON.parse(JSON.stringify(demoStore)),attempt({evaluation:null,overallScore:null,resultStatus:null,evaluationStatus:'FAILED'}));expect(next.modules[0].status).toBe('available');expect(next.attempts[0].evaluationStatus).toBe('FAILED')});
});
