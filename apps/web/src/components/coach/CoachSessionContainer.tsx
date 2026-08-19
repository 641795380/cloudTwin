'use client';
import Link from 'next/link';
import { Mission, TrainingModule } from '@language-tutor/shared-types';
import ConversationPaneContainer from '@/components/conversation-pane/ConversationPaneContainer';
import AudioRecorderContainer from '@/components/audio-recorder/AudioRecorderContainer';
import { useVoiceConversation } from '@/hooks/useVoiceConversation';
import { useCoachSession } from '@/hooks/useCoachSession';
import { CoachPanel } from './CoachPanel';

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
      <CoachPanel stage={coach.stage} checklist={coach.checklist} evaluation={coach.evaluation} challengeHref={`/missions/${mission.id}/modules/${module.id}/challenge`} recorder={practicing ? <AudioRecorderContainer onComplete={handleRecording} isProcessing={voice.processing} /> : undefined} error={voice.error} audioPaused={voice.audioPaused} onShowDemo={coach.showDemo} onStartTry={coach.startTry} onContinue={coach.continueAfterFeedback} onToggleAudio={voice.toggleAudio} onStopAudio={voice.stopAudio} />
    </div>
  </div>;
}
