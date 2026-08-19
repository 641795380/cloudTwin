'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mission, ModuleAttempt, TrainingModule } from '@language-tutor/shared-types';
import ConversationPaneContainer from '@/components/conversation-pane/ConversationPaneContainer';
import AudioRecorderContainer from '@/components/audio-recorder/AudioRecorderContainer';
import { useVoiceConversation } from '@/hooks/useVoiceConversation';
import { didPass, persistAttempt } from '@/lib/cloudtwin/pass-rules';
import { readCloudTwinStore } from '@/lib/cloudtwin/storage';
import { demoCustomerPersona } from '@/lib/cloudtwin/customer-persona';

const objectiveLabels = ['Introduce yourself', 'Explain your role', 'Clarify meeting purpose', 'Transition to customer needs'];

export function ChallengeSessionContainer({ mission, module }: { mission: Mission; module: TrainingModule }) {
  const router = useRouter();
  const voice = useVoiceConversation({ mission, module, mode: 'challenge' });
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');
  async function finish() {
    setEvaluating(true); setError('');
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || '';
      const history = voice.messages.map(message => ({ role: message.role === 'tutor' ? 'assistant' as const : 'user' as const, text: message.text }));
      const response = await fetch(`${base}/api/cloudtwin/challenge/evaluate`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': localStorage.getItem('language-tutor-api-key') || '' }, body: JSON.stringify({ mission, module, history }) });
      const evaluation = await response.json();
      if (!response.ok) throw new Error(evaluation.message || '评价失败');
      const attempt: ModuleAttempt = { id: crypto.randomUUID(), missionId: mission.id, moduleId: module.id, createdAt: new Date().toISOString(), history, evaluation, passed: didPass(evaluation) };
      persistAttempt(readCloudTwinStore(), attempt);
      voice.stopAudio();
      router.push(`/missions/${mission.id}/modules/${module.id}/review?attempt=${attempt.id}`);
    } catch (caught) { setError((caught as Error).message); }
    finally { setEvaluating(false); }
  }
  return <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl flex-col px-5 py-5">
    <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold text-primary">AI CUSTOMER CHALLENGE</p><h1 className="text-xl font-black">{module.title}</h1></div><button onClick={finish} disabled={!voice.canEvaluate || evaluating} className="rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-40">{evaluating ? '正在评价…' : `结束并评价 (${voice.userTurns}/${voice.maxTurns})`}</button></div>
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_320px]">
      <ConversationPaneContainer messages={voice.messages} isProcessing={voice.processing} showCorrections={false} />
      <aside className="flex flex-col justify-between rounded-2xl border bg-card p-5"><div><h2 className="font-bold">Customer Profile</h2><dl className="mt-3 grid grid-cols-[90px_1fr] gap-y-2 text-sm"><dt className="text-muted-foreground">Role</dt><dd className="font-semibold">{demoCustomerPersona.role}</dd><dt className="text-muted-foreground">Industry</dt><dd className="font-semibold">{demoCustomerPersona.industry}</dd><dt className="text-muted-foreground">Style</dt><dd className="font-semibold">Professional / Direct</dd></dl><p className="mt-4 text-xs font-bold text-muted-foreground">MAIN CONCERNS</p><div className="mt-2 flex flex-wrap gap-1.5">{demoCustomerPersona.concerns.map(concern => <span key={concern} className="rounded-full bg-secondary px-2 py-1 text-xs">{concern}</span>)}</div>{voice.simulationPhase && <p className="mt-4 rounded-lg bg-primary/10 px-3 py-2 text-sm font-bold text-primary">Full Simulation · {voice.simulationPhase}</p>}<p className="mt-5 text-xs font-bold text-muted-foreground">YOUR OBJECTIVE</p><div className="mt-2 space-y-2">{objectiveLabels.map((label, index) => <p key={label} className="text-sm">{index < voice.coverage.length ? '✓' : '□'} {label}</p>)}</div><div className="mt-4 flex gap-2"><button onClick={voice.toggleAudio} className="rounded-lg border px-3 py-1.5 text-xs">{voice.audioPaused ? '继续播放' : '暂停播放'}</button><button onClick={voice.stopAudio} className="rounded-lg border px-3 py-1.5 text-xs">跳过语音</button></div>{[voice.error, error].filter(Boolean).map(message => <p key={message} className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{message}</p>)}</div><AudioRecorderContainer onComplete={voice.onComplete} isProcessing={voice.processing || evaluating} disabled={voice.userTurns >= voice.maxTurns} /></aside>
    </div>
  </div>;
}
