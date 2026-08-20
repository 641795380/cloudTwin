import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ChallengeTurnResponse, CoachTurnResponse, CloudTwinConversationTurn, EvaluationResponse, Mission, TrainingModule } from '@language-tutor/shared-types';
import { Pool, RowDataPacket } from 'mysql2/promise';
import { AI_MODEL_PROVIDER, AiModelProvider } from '../ai/ai-model.provider';
import { DATABASE_POOL } from '../persistence/database.provider';
import { SPEECH_SYNTHESIS_PROVIDER, SpeechSynthesisProvider } from '../speech/speech-synthesis.provider';
import { normalizeEvaluation, resultStatusFor } from './validators';
import { demoCustomerPersona } from './customer-persona';

type TurnBody = { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[]; audioBase64: string; mimeType?: string; voice?: string; simulationPhase?: string };

@Injectable()
export class ConversationService {
  constructor(
    @Inject(AI_MODEL_PROVIDER) private readonly model: AiModelProvider,
    @Inject(SPEECH_SYNTHESIS_PROVIDER) private readonly speech: SpeechSynthesisProvider,
    @Inject(DATABASE_POOL) private readonly pool: Pool | null,
  ) {}
  private key(clientApiKey?: string) {
    const apiKey = process.env.BAILIAN_API_KEY || process.env.DASHSCOPE_API_KEY || clientApiKey;
    if (!apiKey) throw new BadRequestException('服务端未配置百炼 API Key。');
    return apiKey;
  }

  async coach(body: TurnBody, apiKey?: string): Promise<CoachTurnResponse> {
    const key = this.key(apiKey);
    const userTranscript = await this.model.transcribeAudio({ apiKey: key, task: 'coach-audio', systemInstruction: 'You are a precise English speech transcriber.', prompt: 'Transcribe exactly what the speaker says. Return only the transcript, without explanation, labels, Markdown, or JSON.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const objectives = body.module.learningObjectives.length ? body.module.learningObjectives : body.module.keyPoints.length ? body.module.keyPoints : [body.module.title];
    const indexedObjectives = objectives.map((objective, index) => `${index}: ${objective}`).join('\n');
    const r: any = await this.model.generateStructured({ apiKey: key, task: 'coach-response', systemInstruction: `You are an evidence-based AI business English Coach. Prioritize task completion, communication strategy and professional accuracy before language corrections. Only mark an objective complete when the learner's latest utterance contains explicit evidence for it. A greeting, acknowledgement, or short filler such as Hi, Hello, Yes, OK or Thanks completes no objective. Evidence must be an exact quote copied from the latest utterance. Give focused guidance and only one main improvement. Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`, history: body.history, prompt: `Objectives:\n${indexedObjectives}\n\nThe learner's latest utterance is: ${JSON.stringify(userTranscript)}. Return ONLY JSON {"coachText":"","completedObjectiveIndexes":[],"objectiveEvidence":[{"objectiveIndex":0,"evidence":"exact quote from latest utterance"}],"primaryIssue":"","coachTip":"","suggestedExpression":"","corrections":[{"original":"","corrected":"","explanation":""}],"vocabularySuggestions":[{"original":"","suggestion":"","context":""}],"pronunciationTips":[{"word":"","tip":""}]}. Do not award completion from conversation history, intent, or politeness alone.` });
    const coachText = typeof r.coachText === 'string' ? r.coachText : '';
    const normalizedTranscript = userTranscript.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim();
    const greetingOnly = /^(hi|hello|hey|ok|okay|yes|thanks|thank you|good morning|good afternoon|good evening|你好|嗨|好的|谢谢)$/.test(normalizedTranscript);
    const claimedIndexes = new Set((Array.isArray(r.completedObjectiveIndexes) ? r.completedObjectiveIndexes : []).filter((value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0 && Number(value) < objectives.length));
    const objectiveEvidence: CoachTurnResponse['objectiveEvidence'] = greetingOnly ? [] : (Array.isArray(r.objectiveEvidence) ? r.objectiveEvidence : []).flatMap((item: any): CoachTurnResponse['objectiveEvidence'] => {
      const objectiveIndex = Number(item?.objectiveIndex);
      const evidence = typeof item?.evidence === 'string' ? item.evidence.trim() : '';
      const normalizedEvidence = evidence.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim();
      return Number.isInteger(objectiveIndex) && claimedIndexes.has(objectiveIndex) && normalizedEvidence.length >= 3 && normalizedTranscript.includes(normalizedEvidence)
        ? [{ objectiveIndex, evidence }]
        : [];
    });
    const completedObjectiveIndexes = Array.from(new Set<number>(objectiveEvidence.map(item => item.objectiveIndex))).sort((a, b) => a - b);
    return { userTranscript, coachText, completedObjectiveIndexes, objectiveEvidence, primaryIssue: typeof r.primaryIssue === 'string' ? r.primaryIssue : undefined, coachTip: typeof r.coachTip === 'string' ? r.coachTip : undefined, suggestedExpression: typeof r.suggestedExpression === 'string' ? r.suggestedExpression : undefined, corrections: Array.isArray(r.corrections) ? r.corrections : [], vocabularySuggestions: Array.isArray(r.vocabularySuggestions) ? r.vocabularySuggestions : [], pronunciationTips: Array.isArray(r.pronunciationTips) ? r.pronunciationTips : [], audioBase64: (await this.speech.synthesize(coachText, body.voice)) || '' };
  }

  async challenge(body: TurnBody, apiKey?: string): Promise<ChallengeTurnResponse> {
    const key = this.key(apiKey);
    const stage = body.simulationPhase ? `This is a full simulation. The current meeting phase is "${body.simulationPhase}". Keep the conversation in that phase and transition naturally.` : '';
    const userTranscript = await this.model.transcribeAudio({ apiKey: key, task: 'challenge-audio', systemInstruction: 'You are a precise English speech transcriber.', prompt: 'Transcribe exactly what the speaker says. Return only the transcript, without explanation, labels, Markdown, or JSON.', audioBase64: body.audioBase64, mimeType: body.mimeType });
    const systemInstruction = `You are a customer in a professional business simulation. You are NOT a tutor, coach, or the user. Stay in character at all times. The user is a seller, solution architect, product specialist, or business professional. Respond naturally as the customer. Never repeat or merely paraphrase the user's sentence. Never correct language, teach, provide hints, mention scoring, or reveal hidden information unnaturally. Ask concise realistic follow-up questions. If unclear, ask for clarification. Persona: ${JSON.stringify(demoCustomerPersona)}. ${stage} Mission: ${JSON.stringify(body.mission)} Module: ${JSON.stringify(body.module)}`;
    const generateCustomerReply = (prompt: string) => this.model.generateStructured<any>({
      apiKey: key,
      task: 'challenge-response',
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

  async evaluate(body: { mission: Mission; module: TrainingModule; history: CloudTwinConversationTurn[]; userId?: string; sessionId?: string }, apiKey?: string): Promise<EvaluationResponse> {
    if (!body.history?.length) throw new BadRequestException('Challenge 对话为空，无法评价。');
    const previous = await this.previousEvaluation(body.userId, body.sessionId);
    const r = await this.model.generateStructured<unknown>({ apiKey: this.key(apiKey), task: 'evaluation', systemInstruction: 'You evaluate job capability and business English using only evidence in the current complete transcript. Use the previous review only to explain progress; never copy its scores into the current scores. Return six integer current scores from 0 to 100 and supporting feedback. Do not return overall score, score changes, or pass/fail; the application computes them.', prompt: `Evaluate this complete customer challenge against the mission, current module, learning objectives and key points. Compare it with the previous review when present. Return ONLY JSON matching {"jobCapability":{"taskCompletion":78,"professionalAccuracy":72,"customerHandling":68},"language":{"professionalVocabulary":74,"fluency":70,"grammar":76},"strengths":[""],"improvements":[""],"missedKeyPoints":[""],"betterExpressions":[{"original":"","improved":"","explanation":""}],"summary":"","progressSummary":"","nextTrainingFocus":[""]}. Every one of the six scores is required and must be an integer from 0 to 100. Mission:${JSON.stringify(body.mission)} Module:${JSON.stringify(body.module)} Previous review:${JSON.stringify(previous?.review || null)} Current complete conversation:${JSON.stringify(body.history)}` });
    try {
      const evaluation = normalizeEvaluation(r);
      if (previous) evaluation.comparison = {
        previousSessionId: previous.sessionId,
        previousOverallScore: previous.review.overallScore,
        overallScoreChange: evaluation.overallScore - previous.review.overallScore,
        dimensions: {
          taskCompletion: evaluation.jobCapability.taskCompletion - previous.review.jobCapability.taskCompletion,
          professionalAccuracy: evaluation.jobCapability.professionalAccuracy - previous.review.jobCapability.professionalAccuracy,
          customerHandling: evaluation.jobCapability.customerHandling - previous.review.jobCapability.customerHandling,
          professionalVocabulary: evaluation.language.professionalVocabulary - previous.review.language.professionalVocabulary,
          fluency: evaluation.language.fluency - previous.review.language.fluency,
          grammar: evaluation.language.grammar - previous.review.language.grammar,
        },
      };
      return { evaluation, overallScore: evaluation.overallScore, resultStatus: resultStatusFor(evaluation.overallScore), evaluationStatus: 'COMPLETED' };
    } catch {
      throw new BadRequestException('评分结构不完整，请重新生成评价。');
    }
  }

  private async previousEvaluation(userPublicId?: string, currentSessionId?: string) {
    if (!this.pool || !userPublicId) return null;
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT e.overall_score,e.task_completion,e.professional_accuracy,e.customer_handling,
              e.professional_vocabulary,e.fluency,e.grammar,e.summary,e.raw_response,
              s.public_id AS session_public_id
       FROM evaluations e
       JOIN training_sessions s ON s.id=e.session_id
       JOIN users u ON u.id=s.user_id
       WHERE u.public_id=? AND s.evaluation_status='COMPLETED'
         AND (? IS NULL OR s.public_id<>?)
       ORDER BY COALESCE(s.completed_at,s.started_at) DESC,s.id DESC LIMIT 1`,
      [userPublicId,currentSessionId || null,currentSessionId || null],
    );
    if (!rows[0]) return null;
    const row = rows[0];
    const raw = typeof row.raw_response === 'string' ? JSON.parse(row.raw_response) : row.raw_response;
    return {
      sessionId: String(row.session_public_id),
      review: {
        overallScore: Number(row.overall_score),
        jobCapability: {
          taskCompletion: Number(row.task_completion),
          professionalAccuracy: Number(row.professional_accuracy),
          customerHandling: Number(row.customer_handling),
        },
        language: {
          professionalVocabulary: Number(row.professional_vocabulary),
          fluency: Number(row.fluency),
          grammar: Number(row.grammar),
        },
        summary: String(row.summary || ''),
        strengths: Array.isArray(raw?.strengths) ? raw.strengths : [],
        improvements: Array.isArray(raw?.improvements) ? raw.improvements : [],
        nextTrainingFocus: Array.isArray(raw?.nextTrainingFocus) ? raw.nextTrainingFocus : [],
      },
    };
  }
}
