import { AiModelProvider } from '../ai/ai-model.provider';
import { SpeechSynthesisProvider } from '../speech/speech-synthesis.provider';
import { ConversationService } from './conversation.service';
import { demo } from './test-fixture';

const model = { generateStructured: jest.fn(), generateText: jest.fn(), generateWithAudio: jest.fn(), transcribeAudio: jest.fn() } as jest.Mocked<AiModelProvider>;
const speech = { synthesize: jest.fn() } as jest.Mocked<SpeechSynthesisProvider>;

describe('Coach objective evidence', () => {
  beforeEach(() => { jest.clearAllMocks(); speech.synthesize.mockResolvedValue(null); });

  it('never completes an objective for a greeting, even if the model claims one', async () => {
    model.transcribeAudio.mockResolvedValue('Hi');
    model.generateStructured.mockResolvedValue({ coachText: 'Please add detail.', completedObjectiveIndexes: [0], objectiveEvidence: [{ objectiveIndex: 0, evidence: 'Hi' }] });
    const response = await new ConversationService(model, speech, null).coach({ ...demo, audioBase64: 'audio' }, 'key');
    expect(response.completedObjectiveIndexes).toEqual([]);
    expect(response.objectiveEvidence).toEqual([]);
  });

  it('accepts only claimed objectives backed by an exact quote from the transcript', async () => {
    model.transcribeAudio.mockResolvedValue('Our platform uses serverless inference to scale automatically.');
    model.generateStructured.mockResolvedValue({ coachText: 'Good.', completedObjectiveIndexes: [0, 1], objectiveEvidence: [{ objectiveIndex: 0, evidence: 'serverless inference' }, { objectiveIndex: 1, evidence: 'a phrase the learner never said' }] });
    const response = await new ConversationService(model, speech, null).coach({ ...demo, audioBase64: 'audio' }, 'key');
    expect(response.completedObjectiveIndexes).toEqual([0]);
    expect(response.objectiveEvidence).toEqual([{ objectiveIndex: 0, evidence: 'serverless inference' }]);
  });
});
