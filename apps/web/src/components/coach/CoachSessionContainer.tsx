'use client';
import Link from 'next/link';
import { CoachTurnResponse, Mission, TrainingModule } from '@language-tutor/shared-types';
import ConversationPaneContainer from '@/components/conversation-pane/ConversationPaneContainer';
import AudioRecorderContainer from '@/components/audio-recorder/AudioRecorderContainer';
import { useVoiceConversation } from '@/hooks/useVoiceConversation';
import { useCoachSession } from '@/hooks/useCoachSession';
import { CoachPanel } from './CoachPanel';

const stages = ['learn', 'demo', 'try', 'feedback', 'retry', 'passed'] as const;
const stageLabels = { learn: '学习', demo: '示范', try: '尝试', feedback: '反馈', retry: '改进', passed: '完成' };

export function CoachSessionContainer({ mission, module }: { mission: Mission; module: TrainingModule }) {
  const voice = useVoiceConversation({ mission, module, mode: 'coach' });
  const coach = useCoachSession(module);
  async function handleRecording(input: { audioBase64: string; mimeType: string }) {
    const response = await voice.onComplete(input);
    if (response && 'coachText' in response) coach.submitAttempt(response as CoachTurnResponse);
  }
  const practicing = coach.stage === 'try' || coach.stage === 'retry';
  return <div className="flex flex-1 flex-col gap-3 px-4 py-4">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0"><p className="text-xs font-bold text-accent-foreground">教练带练</p><h1 className="truncate text-lg font-black">{module.title}</h1></div>
      <Link href={`/missions/${mission.id}/modules/${module.id}/challenge`} className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${coach.readyForChallenge ? 'cta-gradient' : 'border text-muted-foreground'}`}>{coach.readyForChallenge ? '已达标，进入实战 →' : '跳过教练 →'}</Link>
    </div>
    <div className="flex shrink-0 gap-2 overflow-x-auto pb-0.5">{stages.map(stage => <span key={stage} className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${coach.stage === stage ? 'cta-gradient' : 'bg-secondary text-muted-foreground'}`}>{stageLabels[stage]}</span>)}</div>
    <div className="min-h-[160px] flex-[1.1]">
      <ConversationPaneContainer messages={voice.messages} isProcessing={voice.processing} showCorrections />
    </div>
    <div className="flex flex-1">
      <CoachPanel definition={coach.definition} stage={coach.stage} checklist={coach.checklist} evaluation={coach.evaluation} challengeHref={`/missions/${mission.id}/modules/${module.id}/challenge`} recorder={practicing ? <AudioRecorderContainer onComplete={handleRecording} isProcessing={voice.processing} /> : undefined} error={voice.error} audioPaused={voice.audioPaused} onShowDemo={coach.showDemo} onStartTry={coach.startTry} onContinue={coach.continueAfterFeedback} onToggleAudio={voice.toggleAudio} onStopAudio={voice.stopAudio} />
    </div>
  </div>;
}
