export interface SpeechSynthesisProvider {
  synthesize(text: string, voice?: string): Promise<string | null>;
}

export const SPEECH_SYNTHESIS_PROVIDER = Symbol('SPEECH_SYNTHESIS_PROVIDER');
