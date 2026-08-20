import type { TrainingModule } from '@language-tutor/shared-types';
import { buildCoachDefinition, coachEvaluationFromResponse, mockCoachEvaluation } from './coach-definition';

const module = {
  id: 'module-3',
  missionId: 'mission-1',
  title: 'Technical Architecture Overview',
  description: 'Explain the MaaS architecture clearly.',
  estimatedMinutes: 10,
  status: 'available',
  priority: 'normal',
  learningObjectives: ['Describe the architecture', 'Explain scalability'],
  keyPoints: ['Serverless inference', 'Auto-scaling'],
  order: 3,
  kind: 'standard',
} satisfies TrainingModule;

describe('module-specific coach definition', () => {
  it('builds learning content and checklist from the current module', () => {
    const definition = buildCoachDefinition(module);
    expect(definition.title).toBe('Technical Architecture Overview');
    expect(definition.objective).toBe('Explain the MaaS architecture clearly.');
    expect(definition.structure).toEqual(['Serverless inference', 'Auto-scaling']);
    expect(definition.checklist.map(item => item.label)).toEqual(['Describe the architecture', 'Explain scalability']);
  });

  it('evaluates the current module checklist instead of the opening checklist', () => {
    const definition = buildCoachDefinition(module);
    const evaluation = mockCoachEvaluation(1, definition.checklist);
    expect(evaluation.checklist.map(item => item.label)).toEqual(['Describe the architecture', 'Explain scalability']);
    expect(evaluation.primaryIssue).toContain('Explain scalability');
  });

  it('marks no objective complete when the evidence response contains no completed index', () => {
    const definition = buildCoachDefinition(module);
    const evaluation = coachEvaluationFromResponse({ userTranscript: 'Hi', coachText: 'Please add detail.', audioBase64: '', completedObjectiveIndexes: [], objectiveEvidence: [], corrections: [], vocabularySuggestions: [], pronunciationTips: [] }, definition.checklist);
    expect(evaluation.taskScore).toBe(0);
    expect(evaluation.checklist.every(item => !item.completed)).toBe(true);
  });

  it('computes completion only from the objective indexes returned by the backend', () => {
    const definition = buildCoachDefinition(module);
    const evaluation = coachEvaluationFromResponse({ userTranscript: 'It uses serverless inference.', coachText: 'Good.', audioBase64: '', completedObjectiveIndexes: [0], objectiveEvidence: [{ objectiveIndex: 0, evidence: 'serverless inference' }], corrections: [], vocabularySuggestions: [], pronunciationTips: [] }, definition.checklist);
    expect(evaluation.taskScore).toBe(50);
    expect(evaluation.checklist.map(item => item.completed)).toEqual([true, false]);
  });
});
