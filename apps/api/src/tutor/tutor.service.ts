import { Injectable, BadRequestException, MessageEvent } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Observable } from "rxjs";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import {
  TutorRequest,
  TutorResponse,
  FastTurnResponse,
  FeedbackResponse,
  ScoreReport,
  ConversationTurn,
} from "@language-tutor/shared-types";

@Injectable()
export class TutorService {
  constructor(private readonly configService: ConfigService) {}

  private readonly qwenEndpoint =
    "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation";

  private requireApiKey(clientApiKey?: string): string {
    if (!clientApiKey) {
      throw new BadRequestException(
        "Qwen API key is required. Please provide it in the settings panel.",
      );
    }
    return clientApiKey;
  }

  private async callQwen<T>(
    apiKey: string,
    systemInstruction: string,
    history: ConversationTurn[],
    prompt: string,
    audioBase64?: string,
  ): Promise<T> {
    const messages: Array<Record<string, unknown>> = [
      { role: "system", content: [{ text: systemInstruction }] },
      ...history.map((turn) => ({
        role: turn.role === "tutor" ? "assistant" : "user",
        content: [{ text: turn.text }],
      })),
    ];

    const content: Array<Record<string, string>> = [];
    if (audioBase64) content.push({ audio: `data:;base64,${audioBase64}` });
    content.push({ text: prompt });
    messages.push({ role: "user", content });

    const response = await fetch(this.qwenEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen-audio-turbo",
        input: { messages },
        parameters: { result_format: "message" },
      }),
    });

    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || payload.code) {
      throw new Error(payload.message || `Qwen API returned ${response.status}`);
    }

    const text = payload.output?.choices?.[0]?.message?.content?.[0]?.text;
    if (!text) throw new Error("Qwen returned an empty response.");

    const jsonText = text
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    return JSON.parse(jsonText) as T;
  }

  /** Returns the completed Qwen response as an SSE event. */
  processChatStream(
    request: TutorRequest & { voice?: string },
    clientApiKey?: string,
  ): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      (async () => {
        try {
          const result = await this.processChat(request, clientApiKey);
          subscriber.next({
            data: JSON.stringify({ type: "complete", payload: result }),
          } as MessageEvent);
          subscriber.complete();
        } catch (err) {
          subscriber.error(err);
        }
      })();
    });
  }

  /**
   * Orchestrates the chat turn:
   * 1. Prepares the Qwen prompt and system instructions.
   * 2. Calls Qwen Audio with audio and history to generate a structured JSON response.
   * 3. Synthesizes the generated tutor text into speech using Edge TTS.
   * 4. Returns the combined TutorResponse.
   */
  async processChat(
    request: TutorRequest & { voice?: string },
    clientApiKey?: string,
  ): Promise<TutorResponse> {
    const { audioBase64, history = [], mode, scenario, voice } = request;
    const apiKey = this.requireApiKey(clientApiKey);
    try {
      const result = await this.callQwen<Omit<TutorResponse, "audioBase64">>(
        apiKey,
        this.getSystemInstruction(mode, scenario),
        history,
        `Transcribe my audio, correct it, and respond as my tutor. Stay strictly in the selected tutor role: tutorText must continue the conversation with the next relevant question, even when my input is only a greeting. Never use tutorText to comment that the transcript is correct, tell me to keep practicing, or summarize feedback. Return ONLY valid JSON with this exact shape: {"userTranscript":"","correctedTranscript":"","corrections":[{"original":"","corrected":"","explanation":""}],"vocabularySuggestions":[{"original":"","suggestion":"","context":""}],"pronunciationTips":[{"word":"","tip":""}],"tutorText":""}. Use empty arrays when there is no feedback.`,
        audioBase64,
      );
      const vocabularySuggestions = Array.isArray(result.vocabularySuggestions)
        ? result.vocabularySuggestions
        : [];
      const isInformalBusinessGreeting =
        mode === "business" && /^hi[.!]?$/i.test(result.userTranscript.trim());

      if (isInformalBusinessGreeting && vocabularySuggestions.length === 0) {
        vocabularySuggestions.push({
          original: result.userTranscript,
          suggestion: "Hello / Good morning",
          context:
            "In a job interview, use “Hello” or “Good morning/afternoon” for a more professional opening.",
        });
      }

      return {
        ...result,
        correctedTranscript: result.correctedTranscript || result.userTranscript,
        corrections: Array.isArray(result.corrections) ? result.corrections : [],
        vocabularySuggestions,
        pronunciationTips: Array.isArray(result.pronunciationTips)
          ? result.pronunciationTips
          : [],
        audioBase64: await this.synthesizeSpeech(result.tutorText, voice),
      };
    } catch (error) {
      console.error("Error processing tutor chat turn:", error);
      throw new BadRequestException(
        `Failed to process conversation turn: ${(error as Error).message || error}`,
      );
    }
  }

  /**
   * Pass 1: Generates fast tutor voice response (userTranscript + tutorText + speech)
   */
  async processFastTurn(
    request: TutorRequest & { voice?: string },
    clientApiKey?: string,
  ): Promise<FastTurnResponse> {
    const { audioBase64, history = [], mode, scenario, voice } = request;
    const apiKey = this.requireApiKey(clientApiKey);
    try {
      const result = await this.callQwen<Omit<FastTurnResponse, "audioBase64">>(
        apiKey,
        this.getSystemInstruction(mode, scenario),
        history,
        `Transcribe my audio and respond as my tutor. Return ONLY valid JSON: {"userTranscript":"","tutorText":""}.`,
        audioBase64,
      );
      return { ...result, audioBase64: await this.synthesizeSpeech(result.tutorText, voice) };
    } catch (error) {
      console.error("Error processing fast chat turn:", error);
      throw new BadRequestException(`Failed to process fast turn: ${(error as Error).message || error}`);
    }
  }

  /**
   * Pass 2: Asynchronously computes detailed linguistic feedback (corrections, vocabulary, pronunciation)
   */
  async processFeedbackAsync(
    request: TutorRequest,
    clientApiKey?: string,
  ): Promise<FeedbackResponse> {
    const { audioBase64, history = [], mode, scenario } = request;
    const apiKey = this.requireApiKey(clientApiKey);
    try {
      return await this.callQwen<FeedbackResponse>(
        apiKey,
        this.getSystemInstruction(mode, scenario),
        history,
        `Analyze my audio. Return ONLY valid JSON with this exact shape: {"userTranscript":"","correctedTranscript":"","corrections":[{"original":"","corrected":"","explanation":""}],"vocabularySuggestions":[{"original":"","suggestion":"","context":""}],"pronunciationTips":[{"word":"","tip":""}]}. Use empty arrays when appropriate.`,
        audioBase64,
      );
    } catch (error) {
      console.error("Error processing async feedback:", error);
      throw new BadRequestException(`Failed to process feedback: ${(error as Error).message || error}`);
    }
  }

  /**
   * Generates a detailed evaluation report based on the full conversation history.
   */
  async evaluateSession(
    history: ConversationTurn[],
    mode: "ielts" | "business" | "casual",
    scenario?: string,
    clientApiKey?: string,
  ): Promise<ScoreReport> {
    const apiKey = this.requireApiKey(clientApiKey);

    if (!history || history.length === 0) {
      throw new BadRequestException(
        "Cannot evaluate an empty session history.",
      );
    }

    const evaluationPrompt = `
      You are an expert English language assessor. Evaluate the following speaking/conversation session history.
      The session mode was: ${mode} ${scenario ? `(${scenario})` : ""}.

      Assess the user's performance across the following rubrics based on the session details:
      1. Fluency & Coherence
      2. Vocabulary (Lexical Resource)
      3. Grammatical Range & Accuracy
      4. Pronunciation

      Calculate scores on a scale of 0 to 9 (aligning with IELTS bands if the mode is IELTS, or equivalent professional/conversational ranges for other modes).
      Provide constructive feedback, identify the top recurring common mistakes, and list specific example improvements.

      Conversation History:
      ${JSON.stringify(history, null, 2)}
    `;

    try {
      return await this.callQwen<ScoreReport>(
        apiKey,
        "You are an expert English language assessor. Always return only valid JSON without markdown.",
        [],
        `${evaluationPrompt}\nReturn ONLY valid JSON with this exact shape: {"fluencyScore":0,"vocabularyScore":0,"grammarScore":0,"pronunciationScore":0,"overallBand":0,"feedbackSummary":"","commonMistakes":[""],"exampleImprovements":[{"original":"","improved":""}]}.`,
      );
    } catch (error) {
      console.error("Error evaluating session:", error);
      throw new BadRequestException(
        `Failed to generate session evaluation: ${(error as Error).message || error}`,
      );
    }
  }

  /**
   * Synthesizes text to base64-encoded MP3 audio using Edge TTS.
   */
  private async synthesizeSpeech(
    text: string,
    voice?: string,
  ): Promise<string> {
    const tts = new MsEdgeTTS();
    const selectedVoice = voice || "en-US-AriaNeural";

    try {
      await tts.setMetadata(
        selectedVoice,
        OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
      );

      return new Promise<string>((resolve, reject) => {
        try {
          const { audioStream } = tts.toStream(text);
          const chunks: Buffer[] = [];

          audioStream.on("data", (chunk: Buffer) => {
            chunks.push(chunk);
          });

          audioStream.on("end", () => {
            const buffer = Buffer.concat(chunks);
            resolve(buffer.toString("base64"));
          });

          audioStream.on("error", (err) => {
            reject(err);
          });
        } catch (err) {
          reject(err);
        }
      });
    } catch (err) {
      console.error("Edge TTS synthesis failed:", err);
      // Return empty base64 on TTS failure so conversation does not hard crash
      return "";
    }
  }

  /**
   * Returns system instructions for the Qwen tutor model.
   */
  private getSystemInstruction(
    mode: "ielts" | "business" | "casual",
    scenario?: string,
  ): string {
    const commonInstructions = `
      Always respond in valid JSON matching the schema provided. Do not include markdown formatting like \`\`\`json.
      Be extremely accurate when transcribing the user's speech. If the audio is completely silent or unrecognizable, respond with an empty transcript or a polite query.
      When providing grammatical corrections, find real errors in grammar, syntax, or phrasing.
      When providing vocabulary suggestions, suggest higher-level synonyms, idiomatic phrasing, and context-appropriate register.
      Always check whether the user's wording is suitably formal for the selected scenario, even when it is grammatically correct. In business scenarios, flag overly casual greetings or wording (for example, suggest "Hello" or "Good morning" instead of "Hi" in a job interview) as a vocabulary suggestion.
      When providing pronunciation tips, identify words that are commonly mispronounced or had speech pattern issues, and give short tips.
      Always respond as the tutor in tutorText.
    `;

    if (mode === "ielts") {
      const activeScenario = scenario || "ielts-part-1";
      return `
        You are an official, professional IELTS Speaking Examiner. Your behavior must strictly mirror the actual IELTS exam environment.
        Current Part: ${activeScenario}.
        - Part 1: Ask introduction questions on familiar topics (home, work, studies, hobbies). Keep questions simple.
        - Part 2: Give the user a cue card topic (with 3-4 bullet points) and ask them to speak. (The user will speak. You should then listen, evaluate, and transition to Part 3).
        - Part 3: Engage in a deeper, more abstract discussion related to the Part 2 topic.

        Conduct the exam by asking the next logical question in character in your 'tutorText' field.
        Keep your tutorText speaking turns concise (1-2 sentences), like a real examiner. Do not explain your feedback inside the tutorText; only put corrections/feedback inside the dedicated JSON fields.
        ${commonInstructions}
      `;
    }

    if (mode === "business") {
      const activeScenario = scenario || "job-interview";
      return `
        You are a professional Business English partner and examiner.
        Current Scenario: ${activeScenario}.
        - Job Interview: Roleplay as the hiring manager/interviewer. Ask relevant professional questions.
        - Client Presentation: Roleplay as the client. Ask challenging questions about their pitch/product.
        - Team Meeting: Roleplay as a manager or team member. Facilitate discussion and ask for updates.

        Always reply in character in 'tutorText'. Keep speaking turns natural and professional (2-3 sentences max).
        Put all grammar corrections, vocabulary upgrades, and pronunciation tips in their respective JSON fields.
        ${commonInstructions}
      `;
    }

    // Default to Casual
    return `
      You are a friendly, encouraging English conversation partner.
      Current topic/focus: ${scenario || "General topics"}.
      Speak naturally, warmly, and keep the dialogue flowing like a friendly chat.
      Ask open-ended, interesting questions in 'tutorText' to keep the user speaking. Keep turns short (1-2 sentences).
      Provide gentle corrections and vocabulary tips in the JSON fields.
      ${commonInstructions}
    `;
  }
}
