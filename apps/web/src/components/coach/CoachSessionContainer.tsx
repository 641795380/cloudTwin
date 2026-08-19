'use client';
import Link from 'next/link';
import { Mission, TrainingModule } from '@language-tutor/shared-types';
import ConversationPaneContainer from '@/components/conversation-pane/ConversationPaneContainer';
import AudioRecorderContainer from '@/components/audio-recorder/AudioRecorderContainer';
import { useVoiceConversation } from '@/hooks/useVoiceConversation';
import { useCoachSession } from '@/hooks/useCoachSession';

const stages = ['learn', 'demo', 'try', 'feedback', 'retry', 'passed'] as const;
const stageLabels = { learn: '学习', demo: '示范', try: '尝试', feedback: '反馈', retry: '改进', passed: '完成' };

export function CoachSessionContainer({ mission, module }: { mission: Mission; module: TrainingModule }) {
  const voice = useVoiceConversation({ mission, module, mode: 'coach' });
  const coach = useCoachSession();
  async function handleRecording(input: { audioBase64: string; mimeType: string }) {
    if (await voice.onComplete(input)) coach.submitMockAttempt();
  }
  const practicing = coach.stage === 'try' || coach.stage === 'retry';
  return <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl flex-col px-5 py-5">
    <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold text-primary">LEARN WITH COACH</p><h1 className="text-xl font-black">{module.title}</h1></div><Link href={`/missions/${mission.id}/modules/${module.id}/challenge`} className={`rounded-xl px-4 py-2 font-semibold ${coach.stage === 'passed' ? 'bg-primary text-white' : 'border text-muted-foreground'}`}>{coach.stage === 'passed' ? '进入 Customer 实战 →' : '跳过 Coach →'}</Link></div>
    <div className="mb-4 flex gap-2 overflow-x-auto">{stages.map(stage => <span key={stage} className={`rounded-full px-3 py-1 text-xs font-bold ${coach.stage === stage ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground'}`}>{stageLabels[stage]}</span>)}</div>
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_320px]">
      <ConversationPaneContainer messages={voice.messages} isProcessing={voice.processing} showCorrections />
      <aside className="flex flex-col justify-between rounded-2xl border bg-card p-5"><div><h2 className="font-bold">Coach 状态机 · {stageLabels[coach.stage]}</h2><p className="mt-2 text-sm text-muted-foreground">Step 3 暂用模拟评价验证 Learn → Demo → Try → Feedback → Retry → Passed 流程。</p><div className="mt-4 space-y-2">{coach.checklist.map(item => <p key={item.id} className="text-sm">{item.completed ? '✓' : '□'} {item.label}</p>)}</div>{coach.evaluation && <p className="mt-4 text-sm font-bold">任务完成度：{coach.evaluation.checklist.filter(item => item.completed).length}/{coach.evaluation.checklist.length} · {coach.evaluation.taskScore} 分</p>}{coach.stage === 'learn' && <button onClick={coach.showDemo} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">查看示范</button>}{coach.stage === 'demo' && <button onClick={coach.startTry} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">开始尝试</button>}{coach.stage === 'feedback' && <button onClick={coach.continueAfterFeedback} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">{coach.evaluation && coach.evaluation.taskScore >= 80 ? '查看结果' : '再试一次'}</button>}<div className="mt-4 flex gap-2"><button onClick={voice.toggleAudio} className="rounded-lg border px-3 py-1.5 text-xs">{voice.audioPaused ? '继续播放' : '暂停播放'}</button><button onClick={voice.stopAudio} className="rounded-lg border px-3 py-1.5 text-xs">跳过语音</button></div>{voice.error && <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{voice.error}</p>}</div>{practicing && <AudioRecorderContainer onComplete={handleRecording} isProcessing={voice.processing} />}</aside>
    </div>
  </div>;
}
