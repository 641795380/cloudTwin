import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ChallengeTurnResponse, CoachTurnResponse, CloudTwinConversationTurn, EvaluationResponse, Mission, TrainingModule } from '@language-tutor/shared-types';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { SPEECH_SYNTHESIS_PROVIDER, SpeechSynthesisProvider } from '../speech/speech-synthesis.provider';
import { normalizeEvaluation, resultStatusFor } from './validators';
import { demoCustomerPersona } from './customer-persona';

type TurnBody = { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[]; audioBase64: string; mimeType?: string; voice?: string; simulationPhase?: string };

@Injectable()
export class ConversationService {
  constructor(@Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider, @Inject(SPEECH_SYNTHESIS_PROVIDER) private readonly speech: SpeechSynthesisProvider) {}
  private key(apiKey?: string) { const key = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || apiKey; if (!key) throw new BadRequestException('服务端未配置百炼 API Key。'); return key; }

  async coach(body: TurnBody, apiKey?: string): Promise<CoachTurnResponse> {
    const key = this.key(apiKey);
    const userTranscript = await this.model.transcribeAudio({ apiKey: key, task: 'coach-audio', systemInstruction: 'You are a precise English speech transcriber.', prompt: 'Transcribe exactly what the speaker says. Return only the transcript, without explanation, labels, Markdown, or JSON.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const r: any = await this.model.generateStructured({ apiKey: key, task: 'evaluation', systemInstruction: `You are an AI business English Coach. Prioritize task completion, communication strategy and professional accuracy before language corrections. Give focused guidance and only one main improvement. Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`, history: body.history, prompt: `The learner said: ${JSON.stringify(userTranscript)}. Coach the learner and return ONLY JSON {"coachText":"","corrections":[{"original":"","corrected":"","explanation":""}],"vocabularySuggestions":[{"original":"","suggestion":"","context":""}],"pronunciationTips":[{"word":"","tip":""}]}.` });
    const coachText = typeof r.coachText === 'string' ? r.coachText : '';
    return { userTranscript, coachText, corrections: Array.isArray(r.corrections) ? r.corrections : [], vocabularySuggestions: Array.isArray(r.vocabularySuggestions) ? r.vocabularySuggestions : [], pronunciationTips: Array.isArray(r.pronunciationTips) ? r.pronunciationTips : [], audioBase64: (await this.speech.synthesize(coachText, body.voice)) || '' };
  }

  async challenge(body: TurnBody, apiKey?: string): Promise<ChallengeTurnResponse> {
    const key = this.key(apiKey);
    const stage = body.simulationPhase ? `This is a full simulation. The current meeting phase is "${body.simulationPhase}". Keep the conversation in that phase and transition naturally.` : '';
    const userTranscript = await this.model.transcribeAudio({ apiKey: key, task: 'challenge-audio', systemInstruction: 'You are a precise English speech transcriber.', prompt: 'Transcribe exactly what the speaker says. Return only the transcript, without explanation, labels, Markdown, or JSON.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const systemInstruction = `You are a customer in a professional business simulation. You are NOT a tutor, coach, or the user. Stay in character at all times. The user is a seller, solution architect, product specialist, or business professional. Respond naturally as the customer. Never repeat or merely paraphrase the user's sentence. Never correct language, teach, provide hints, mention scoring, or reveal hidden information unnaturally. Ask concise realistic follow-up questions. If unclear, ask for clarification. Persona: ${JSON.stringify(demoCustomerPersona)}. ${stage} Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`;
    const generateCustomerReply = (prompt: string) => this.model.generateStructured<any>({
      apiKey: key,
      task: 'evaluation',
      systemInstruction,
      history: body.history,
      prompt,
    });
    const responsePrompt = `The user's latest utterance is ${JSON.stringify(userTranscript)}. Respond to that utterance as the customer. Do not repeat or paraphrase it. Return ONLY JSON {"customerText":"","coverageSignals":["exact key point covered"],"shouldEvaluate":false}. coverageSignals must only include module key points genuinely demonstrated.`;
    let r = await generateCustomerReply(responsePrompt);
    const normalized = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const isInvalidReply = (text: unknown) => typeof text !== 'string' || !text.trim() || normalized(text) === normalized(userTranscript);
    if (isInvalidReply(r.customerText)) {
      r = await generateCustomerReply(`Your previous customer reply was invalid because it repeated the user. The user's latest utterance is ${JSON.stringify(userTranscript)}. Give a different, concise, in-character customer response or follow-up question. Return ONLY JSON {"customerText":"","coverageSignals":[],"shouldEvaluate":false}.`);
    }
    const customerText = isInvalidReply(r.customerText)
      ? 'Thank you. Could you tell me more about your role and what you would like to discuss with us today?'
      : r.customerText.trim();
    return { userTranscript, customerText, coverageSignals: Array.isArray(r.coverageSignals) ? r.coverageSignals.filter((x: unknown) => typeof x === 'string') : [], shouldEvaluate: Boolean(r.shouldEvaluate), audioBase64: (await this.speech.synthesize(customerText, body.voice)) || '' };
  }

  async evaluate(body: { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[] }, apiKey?: string): Promise<EvaluationResponse> {
    if (!body.history?.length) throw new BadRequestException('Challenge 对话为空，无法评价。');
    const r = await this.model.generateStructured<unknown>({ apiKey: this.key(apiKey), task: 'evaluation', systemInstruction: 'You evaluate job capability and business English using only evidence in the complete transcript. Return six integer scores from 0 to 100 and supporting feedback. Do not return overall score or pass/fail; the application computes them.', prompt: `Evaluate this complete customer challenge against the mission, current module, mission objectives, module learning objectives and key points. Return ONLY JSON matching {"jobCapability":{"taskCompletion":78,"professionalAccuracy":72,"customerHandling":68},"language":{"professionalVocabulary":74,"fluency":70,"grammar":76},"strengths":[""],"improvements":[""],"missedKeyPoints":[""],"betterExpressions":[{"original":"","improved":"","explanation":""}],"summary":""}. Every one of the six scores is required and must be an integer from 0 to 100. Mission:${JSON.stringify(body.mission)} Module:${JSON.stringify(body.module)} Complete conversation:${JSON.stringify(body.history)}` });
    try {
      const evaluation = normalizeEvaluation(r);
      return { evaluation, overallScore: evaluation.overallScore, resultStatus: resultStatusFor(evaluation.overallScore), evaluationStatus: 'COMPLETED' };
    } catch {
      throw new BadRequestException('评分结构不完整，请重新生成评价。');
    }
  }
}
