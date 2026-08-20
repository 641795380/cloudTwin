'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EvaluationResponse, Mission, TrainingModule, TrainingSessionResult } from '@language-tutor/shared-types';
import ConversationPaneContainer from '@/components/conversation-pane/ConversationPaneContainer';
import AudioRecorderContainer from '@/components/audio-recorder/AudioRecorderContainer';
import { useVoiceConversation } from '@/hooks/useVoiceConversation';
import { persistAttempt } from '@/lib/cloudtwin/pass-rules';
import { readCloudTwinStore } from '@/lib/cloudtwin/storage';
import { demoCustomerPersona } from '@/lib/cloudtwin/customer-persona';

const objectives = [
  { id: 'introduction', label: '介绍自己' },
  { id: 'role', label: '说明职责' },
  { id: 'meeting_purpose', label: '明确会议目的' },
  { id: 'customer_needs', label: '自然转向客户需求' },
] as const;
const concernLabels: Record<string, string> = { 'Data Security': '数据安全', 'Migration Risk': '迁移风险', Cost: '成本' };
const phaseLabels: Record<string, string> = { Opening: '开场', Discovery: '需求发现', Product: '产品介绍', Technical: '技术讨论', Pricing: '价格讨论', Objection: '异议处理', Closing: '收尾' };

export function ChallengeSessionContainer({ mission, module }: { mission: Mission; module: TrainingModule }) {
  const router = useRouter();
  const voice = useVoiceConversation({ mission, module, mode: 'challenge' });
  const startedAt = useRef(new Date().toISOString());
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');
  async function finish() {
    setEvaluating(true); setError('');
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || '';
      const store = readCloudTwinStore();
      const sessionId = crypto.randomUUID();
      const conversation = voice.messages.map(message => ({ role: message.role === 'tutor' ? 'customer' as const : 'user' as const, text: message.text }));
      const history = conversation.map(message => ({ role: message.role === 'customer' ? 'assistant' as const : 'user' as const, text: message.text }));
      const response = await fetch(`${base}/api/cloudtwin/challenge/evaluate`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': localStorage.getItem('language-tutor-api-key') || '' }, body: JSON.stringify({ mission, module, history, userId: store.profile.id, sessionId }) });
      const result: EvaluationResponse | { message?: string } | null = await response.json().catch(() => null);
      const baseSession = { sessionId, userId: store.profile.id, missionId: mission.id, moduleId: module.id, startedAt: startedAt.current, completedAt: new Date().toISOString(), conversation };
      const session: TrainingSessionResult = response.ok
        ? { ...baseSession, evaluation: (result as EvaluationResponse).evaluation, overallScore: (result as EvaluationResponse).overallScore, resultStatus: (result as EvaluationResponse).resultStatus, evaluationStatus: 'COMPLETED' }
        : { ...baseSession, evaluation: null, overallScore: null, resultStatus: null, evaluationStatus: 'FAILED', evaluationError: (result as { message?: string } | null)?.message || '评分生成失败，请重新生成。' };
      persistAttempt(store, session);
      voice.stopAudio();
      router.push(`/missions/${mission.id}/modules/${module.id}/review?attempt=${sessionId}`);
    } catch (caught) { setError((caught as Error).message); }
    finally { setEvaluating(false); }
  }
  return <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl flex-col px-5 py-5">
    <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold text-primary">AI 客户实战</p><h1 className="text-xl font-black">{module.title}</h1></div><button onClick={finish} disabled={!voice.canEvaluate || evaluating} className="rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-40">{evaluating ? '正在评价…' : `结束并评价 (${voice.userTurns}/${voice.maxTurns})`}</button></div>
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_320px]">
      <ConversationPaneContainer messages={voice.messages} isProcessing={voice.processing} showCorrections={false} />
      <aside className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5"><div className="min-w-0"><h2 className="font-bold">客户画像</h2><dl className="mt-3 grid grid-cols-[90px_1fr] gap-y-2 text-sm"><dt className="text-muted-foreground">职位</dt><dd className="font-semibold">AI 平台负责人</dd><dt className="text-muted-foreground">行业</dt><dd className="font-semibold">金融服务</dd><dt className="text-muted-foreground">沟通风格</dt><dd className="font-semibold">专业 / 直接</dd></dl><p className="mt-4 text-xs font-bold text-muted-foreground">主要关注</p><div className="mt-2 flex flex-wrap gap-1.5">{demoCustomerPersona.concerns.map(concern => <span key={concern} className="rounded-full bg-secondary px-2 py-1 text-xs">{concernLabels[concern] || concern}</span>)}</div>{voice.simulationPhase && <p className="mt-4 rounded-lg bg-primary/10 px-3 py-2 text-sm font-bold text-primary">完整模拟 · {phaseLabels[voice.simulationPhase] || voice.simulationPhase}</p>}<p className="mt-5 text-xs font-bold text-muted-foreground">你的目标</p><div className="mt-2 space-y-2">{objectives.map(objective => <p key={objective.id} className="text-sm">{voice.coverage.includes(objective.id) ? '✓' : '□'} {objective.label}</p>)}</div><div className="mt-4 flex gap-2"><button onClick={voice.toggleAudio} className="rounded-lg border px-3 py-1.5 text-xs">{voice.audioPaused ? '继续播放' : '暂停播放'}</button><button onClick={voice.stopAudio} className="rounded-lg border px-3 py-1.5 text-xs">跳过语音</button></div>{[voice.error, error].filter(Boolean).map(message => <p key={message} className="mt-3 break-words [overflow-wrap:anywhere] rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{message}</p>)}</div><AudioRecorderContainer onComplete={voice.onComplete} isProcessing={voice.processing || evaluating} disabled={voice.userTurns >= voice.maxTurns} /></aside>
    </div>
  </div>;
}
