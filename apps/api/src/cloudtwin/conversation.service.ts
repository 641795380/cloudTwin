import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ChallengeEvaluation, ChallengeTurnResponse, CoachTurnResponse, CloudTwinConversationTurn, Mission, TrainingModule } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { SPEECH_SYNTHESIS_PROVIDER, SpeechSynthesisProvider } from '../speech/speech-synthesis.provider';
import { normalizeEvaluation } from './validators';

type TurnBody = { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[]; audioBase64: string; mimeType?: string; voice?: string; simulationPhase?: string };

@Injectable()
export class ConversationService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider, @Inject(SPEECH_SYNTHESIS_PROVIDER) private readonly speech: SpeechSynthesisProvider) {}
  private key(apiKey?: string) { if (!apiKey) throw new BadRequestException('请先配置 Qwen API Key。'); return apiKey; }

  async coach(body: TurnBody, apiKey?: string): Promise<CoachTurnResponse> {
    const key = this.key(apiKey);
    const userTranscript = await this.model.transcribeAudio({ apiKey: key, task: 'coach-audio', systemInstruction: 'You are a precise English speech transcriber.', prompt: 'Transcribe exactly what the speaker says. Return only the transcript, without explanation, labels, Markdown, or JSON.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const r: any = await this.model.generateStructured({ apiKey: key, task: 'evaluation', systemInstruction: `You are an AI business English Coach. Prioritize task completion, communication strategy and professional accuracy before language corrections. Give focused guidance and only one main improvement. Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`, history: body.history, prompt: `The learner said: ${JSON.stringify(userTranscript)}. Coach the learner and return ONLY JSON {"coachText":"","corrections":[{"original":"","corrected":"","explanation":""}],"vocabularySuggestions":[{"original":"","suggestion":"","context":""}],"pronunciationTips":[{"word":"","tip":""}]}.` });
    const coachText = typeof r.coachText === 'string' ? r.coachText : '';
    return { userTranscript, coachText, corrections: Array.isArray(r.corrections) ? r.corrections : [], vocabularySuggestions: Array.isArray(r.vocabularySuggestions) ? r.vocabularySuggestions : [], pronunciationTips: Array.isArray(r.pronunciationTips) ? r.pronunciationTips : [], audioBase64: (await this.speech.synthesize(coachText, body.voice)) || '' };
  }

  async challenge(body: TurnBody, apiKey?: string): Promise<ChallengeTurnResponse> {
    const stage = body.simulationPhase ? `This is a full simulation. The current meeting phase is "${body.simulationPhase}". Keep the conversation in that phase and transition naturally.` : '';
    const r: any = await this.model.generateWithAudio({ apiKey: this.key(apiKey), systemInstruction: `You are the real customer in a business meeting. Speak English. Do not teach, correct grammar, or reveal answers. Ask natural follow-up questions based on the mission and current module. ${stage} Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`, history: body.history, prompt: 'Transcribe the user and respond in character. Return ONLY JSON {"userTranscript":"","customerText":"","coverageSignals":["exact key point covered"],"shouldEvaluate":false}. coverageSignals must only include module key points genuinely demonstrated.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const customerText = typeof r.customerText === 'string' ? r.customerText : '';
    return { userTranscript: r.userTranscript || '', customerText, coverageSignals: Array.isArray(r.coverageSignals) ? r.coverageSignals.filter((x: unknown) => typeof x === 'string') : [], shouldEvaluate: Boolean(r.shouldEvaluate), audioBase64: (await this.speech.synthesize(customerText, body.voice)) || '' };
  }

  async evaluate(body: { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[] }, apiKey?: string): Promise<ChallengeEvaluation> {
    if (!body.history?.length) throw new BadRequestException('Challenge 对话为空，无法评价。');
    const r = await this.model.generateStructured<unknown>({ apiKey: this.key(apiKey), systemInstruction: 'You evaluate job capability and language. Return scores and evidence only. Never decide pass or fail.', prompt: `Evaluate this customer challenge against mission, objectives and key points. Return ONLY JSON matching {"taskCompletion":0,"professionalAccuracy":0,"professionalVocabulary":0,"fluency":0,"grammar":0,"customerHandling":0,"keyPoints":{"covered":[],"missing":[]},"strengths":[],"improvements":[],"betterExpressions":[{"original":"","better":"","reason":""}]}. Mission:${JSON.stringify(body.mission)} Module:${JSON.stringify(body.module)} History:${JSON.stringify(body.history)}` });
    return normalizeEvaluation(r);
  }
}
