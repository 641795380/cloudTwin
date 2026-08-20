'use client';
import Link from 'next/link';
import { ReactNode } from 'react';
import { CoachChecklistItem, CoachDefinition, CoachEvaluation, CoachStage } from '@/lib/cloudtwin/coach-definition';

type Props = {
  definition: CoachDefinition;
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
  return <aside className="flex w-full flex-1 flex-col rounded-2xl border bg-card/70">
    <div className="min-h-[120px] flex-1 overflow-y-auto p-5">
      {props.stage === 'learn' && <><p className="text-xs font-bold text-accent-foreground">学习 · 本节目标</p><h2 className="mt-2 text-lg font-black">{props.definition.title}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{props.definition.objective}</p><p className="mt-5 text-xs font-bold text-muted-foreground">本节关键点</p><div className="mt-2 flex flex-wrap gap-1 text-xs">{props.definition.structure.map((item, index) => <span key={`${item}-${index}`} className="contents"><span className="rounded-md tag-chip px-2 py-1 font-semibold">{item}</span>{index < props.definition.structure.length - 1 && <span className="py-1 text-muted-foreground">→</span>}</span>)}</div><p className="mt-5 text-xs font-bold text-muted-foreground">本轮目标</p><div className="mt-2"><Checklist items={props.checklist} /></div><button onClick={props.onShowDemo} className="mt-5 w-full rounded-lg cta-gradient px-4 py-2.5 text-sm font-bold">查看示范</button></>}

      {props.stage === 'demo' && <><p className="text-xs font-bold text-accent-foreground">示范 · 教练示范</p><h2 className="mt-2 text-lg font-black">围绕“{props.definition.title}”组织表达</h2><div className="mt-4 space-y-3">{props.definition.demo.map((item, index) => <div key={`${item.label}-${index}`} className="rounded-xl border bg-background/50 p-3"><span className="rounded-full bg-primary/15 px-2 py-1 text-[10px] font-bold text-accent-foreground">{item.label}</span><p className="mt-2 text-sm leading-relaxed">{item.text}</p></div>)}</div><button onClick={props.onStartTry} className="mt-5 w-full rounded-lg cta-gradient px-4 py-2.5 text-sm font-bold">开始尝试</button></>}

      {props.stage === 'try' && <><p className="text-xs font-bold text-accent-foreground">尝试 · 轮到你了</p><h2 className="mt-2 text-lg font-black">现在练习：{props.definition.title}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">围绕本节关键点，用自己的话表达，不需要逐字复制示范。</p><div className="mt-5"><Checklist items={props.checklist} /></div></>}

      {props.stage === 'feedback' && props.evaluation && <><p className="text-xs font-bold text-accent-foreground">反馈 · 任务反馈</p><div className="mt-2 flex items-end justify-between"><h2 className="text-lg font-black">任务完成度 {completed}/{props.evaluation.checklist.length}</h2><strong className="text-2xl text-accent-foreground">{props.evaluation.taskScore}</strong></div><div className="mt-4"><Checklist items={props.evaluation.checklist} /></div>{props.evaluation.primaryIssue && <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"><p className="text-xs font-bold text-amber-500">下一轮只改一个地方</p><p className="mt-2 text-sm font-bold">{props.evaluation.primaryIssue}</p><p className="mt-2 text-sm text-muted-foreground">{props.evaluation.coachTip}</p>{props.evaluation.suggestedExpression && <p className="mt-3 rounded-lg bg-background p-3 text-sm font-semibold text-accent-foreground">“{props.evaluation.suggestedExpression}”</p>}</div>}{props.evaluation.readyForChallenge && <p className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">当前任务已达标，但你仍可以继续练习，直到自己满意为止。</p>}<button onClick={props.onContinue} className="mt-5 w-full rounded-lg cta-gradient px-4 py-2.5 text-sm font-bold">{props.evaluation.primaryIssue ? '根据反馈再试一次' : '继续练习'}</button>{props.evaluation.readyForChallenge && <Link href={props.challengeHref} className="mt-3 block rounded-lg border px-4 py-2.5 text-center text-sm font-bold">完成教练带练，进入客户实战 →</Link>}</>}

      {props.stage === 'retry' && <><p className="text-xs font-bold text-accent-foreground">改进 · 本轮重点</p><h2 className="mt-2 text-lg font-black">{props.evaluation?.primaryIssue || '根据反馈再次练习'}</h2><p className="mt-3 text-sm text-muted-foreground">{props.evaluation?.coachTip}</p>{props.evaluation?.suggestedExpression && <div className="mt-4 rounded-xl border border-primary/25 bg-primary/10 p-4"><p className="text-xs font-bold text-accent-foreground">推荐表达</p><p className="mt-2 text-sm font-semibold">{props.evaluation.suggestedExpression}</p></div>}<p className="mt-5 text-xs font-bold text-muted-foreground">保留已经完成的部分，本轮只修正上面的重点。</p></>}

      {props.stage === 'passed' && <><p className="text-xs font-bold text-emerald-400">已达标 ✓</p><h2 className="mt-2 text-lg font-black">当前任务已达标</h2><p className="mt-3 text-sm text-muted-foreground">达标不会锁定教练带练。你可以继续练习，也可以进入客户实战。</p><div className="mt-4"><Checklist items={props.checklist} /></div><button onClick={props.onContinue} className="mt-5 w-full rounded-lg border px-4 py-2.5 text-sm font-bold">继续练习</button><Link href={props.challengeHref} className="mt-3 block rounded-lg cta-gradient px-4 py-2.5 text-center text-sm font-bold">进入客户实战 →</Link></>}

      {props.error && <p className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{props.error}</p>}
    </div>
    {(props.stage === 'try' || props.stage === 'retry') && <div className="border-t p-4">{props.recorder}</div>}
    <div className="flex gap-2 border-t p-3"><button onClick={props.onToggleAudio} className="flex-1 rounded-lg border px-3 py-1.5 text-xs">{props.audioPaused ? '继续播放' : '暂停播放'}</button><button onClick={props.onStopAudio} className="flex-1 rounded-lg border px-3 py-1.5 text-xs">跳过语音</button></div>
  </aside>;
}
