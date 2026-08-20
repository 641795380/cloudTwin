'use client';
import Link from 'next/link';
import { ReactNode } from 'react';
import { CoachChecklistItem, CoachEvaluation, CoachStage, openingCoachDefinition } from '@/lib/cloudtwin/coach-definition';

type Props = {
  stage: CoachStage;
  checklist: CoachChecklistItem[];
  evaluation: CoachEvaluation | null;
  challengeHref: string;
  recorder?: ReactNode;
  error?: string;
  audioPaused: boolean;
  onShowDemo: () => void;
  onStartTry: () => void;
  onContinue: () => void;
  onToggleAudio: () => void;
  onStopAudio: () => void;
};

const Checklist = ({ items }: { items: CoachChecklistItem[] }) => <div className="space-y-2">{items.map(item => <div key={item.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${item.completed ? 'border-emerald-500/30 bg-emerald-500/5' : 'bg-background/40'}`}><span className={item.completed ? 'text-emerald-600' : 'text-muted-foreground'}>{item.completed ? '✓' : '□'}</span><span>{item.label}</span></div>)}</div>;

export function CoachPanel(props: Props) {
  const completed = props.evaluation?.checklist.filter(item => item.completed).length || 0;
  return <aside className="flex min-h-0 flex-col rounded-2xl border bg-card">
    <div className="min-h-0 flex-1 overflow-y-auto p-5">
      {props.stage === 'learn' && <><p className="text-xs font-bold text-primary">LEARN · 本节目标</p><h2 className="mt-2 text-lg font-black">完成专业会议开场</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{openingCoachDefinition.objective}</p><p className="mt-5 text-xs font-bold text-muted-foreground">推荐结构</p><div className="mt-2 flex flex-wrap gap-1 text-xs">{openingCoachDefinition.structure.map((item, index) => <span key={item} className="contents"><span className="rounded-md bg-secondary px-2 py-1 font-semibold">{item}</span>{index < openingCoachDefinition.structure.length - 1 && <span className="py-1 text-muted-foreground">→</span>}</span>)}</div><p className="mt-5 text-xs font-bold text-muted-foreground">本轮目标</p><div className="mt-2"><Checklist items={props.checklist} /></div><button onClick={props.onShowDemo} className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white">查看示范</button></>}

      {props.stage === 'demo' && <><p className="text-xs font-bold text-primary">DEMO · Coach 示范</p><h2 className="mt-2 text-lg font-black">把四个部分连成一次自然开场</h2><div className="mt-4 space-y-3">{openingCoachDefinition.demo.map(item => <div key={item.label} className="rounded-xl border bg-background/50 p-3"><span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">{item.label}</span><p className="mt-2 text-sm leading-relaxed">{item.text}</p></div>)}</div><button onClick={props.onStartTry} className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white">开始尝试</button></>}

      {props.stage === 'try' && <><p className="text-xs font-bold text-primary">TRY · 轮到你了</p><h2 className="mt-2 text-lg font-black">现在完成一次开场</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">按照刚才的结构，用自己的话表达，不需要完全复制示范。</p><div className="mt-5"><Checklist items={props.checklist} /></div></>}

      {props.stage === 'feedback' && props.evaluation && <><p className="text-xs font-bold text-primary">FEEDBACK · 任务反馈</p><div className="mt-2 flex items-end justify-between"><h2 className="text-lg font-black">任务完成度 {completed}/{props.evaluation.checklist.length}</h2><strong className="text-2xl text-primary">{props.evaluation.taskScore}</strong></div><div className="mt-4"><Checklist items={props.evaluation.checklist} /></div>{props.evaluation.primaryIssue && <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"><p className="text-xs font-bold text-amber-700">下一轮只改一个地方</p><p className="mt-2 text-sm font-bold">{props.evaluation.primaryIssue}</p><p className="mt-2 text-sm text-muted-foreground">{props.evaluation.coachTip}</p>{props.evaluation.suggestedExpression && <p className="mt-3 rounded-lg bg-background p-3 text-sm font-semibold text-primary">“{props.evaluation.suggestedExpression}”</p>}</div>}{props.evaluation.readyForChallenge && <p className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">当前任务已达标，但你仍可以继续练习，直到自己满意为止。</p>}<button onClick={props.onContinue} className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white">{props.evaluation.primaryIssue ? '根据反馈再试一次' : '继续练习'}</button>{props.evaluation.readyForChallenge && <Link href={props.challengeHref} className="mt-3 block rounded-lg border px-4 py-2.5 text-center text-sm font-bold">完成 Coach，进入 Customer 实战 →</Link>}</>}

      {props.stage === 'retry' && <><p className="text-xs font-bold text-primary">RETRY · 本轮重点</p><h2 className="mt-2 text-lg font-black">{props.evaluation?.primaryIssue || '根据反馈再次练习'}</h2><p className="mt-3 text-sm text-muted-foreground">{props.evaluation?.coachTip}</p>{props.evaluation?.suggestedExpression && <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4"><p className="text-xs font-bold text-primary">推荐表达</p><p className="mt-2 text-sm font-semibold">{props.evaluation.suggestedExpression}</p></div>}<p className="mt-5 text-xs font-bold text-muted-foreground">保留已经完成的部分，本轮只修正上面的重点。</p></>}

      {props.stage === 'passed' && <><p className="text-xs font-bold text-emerald-600">READY ✓</p><h2 className="mt-2 text-lg font-black">当前任务已达标</h2><p className="mt-3 text-sm text-muted-foreground">达标不会锁定 Coach。你可以继续练习，也可以进入 Customer 实战。</p><div className="mt-4"><Checklist items={props.checklist} /></div><button onClick={props.onContinue} className="mt-5 w-full rounded-lg border px-4 py-2.5 text-sm font-bold">继续练习</button><Link href={props.challengeHref} className="mt-3 block rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-bold text-white">进入 Customer 实战 →</Link></>}

      {props.error && <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{props.error}</p>}
    </div>
    {(props.stage === 'try' || props.stage === 'retry') && <div className="border-t p-4">{props.recorder}</div>}
    <div className="flex gap-2 border-t p-3"><button onClick={props.onToggleAudio} className="flex-1 rounded-lg border px-3 py-1.5 text-xs">{props.audioPaused ? '继续播放' : '暂停播放'}</button><button onClick={props.onStopAudio} className="flex-1 rounded-lg border px-3 py-1.5 text-xs">跳过语音</button></div>
  </aside>;
}
