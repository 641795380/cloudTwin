'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { EvaluationResponse, TrainingSessionResult } from '@language-tutor/shared-types';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';
import { persistAttempt } from '@/lib/cloudtwin/pass-rules';

const Score = ({ label, value }: { label: string; value: number }) => <div><div className="flex justify-between text-sm"><span>{label}</span><strong>{value}</strong></div><div className="mt-1 h-2 rounded bg-secondary"><div className="h-full rounded bg-primary" style={{ width: `${value}%` }} /></div></div>;
const statusLabels = { PASSED: '已通过', REVIEW_RECOMMENDED: '建议复习', NEEDS_IMPROVEMENT: '需要改进' } as const;

export function SessionReviewContainer({ missionId, moduleId }: { missionId: string; moduleId: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const { store } = useCloudTwinStore();
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');
  const attempt = store?.attempts.find(item => item.sessionId === params.get('attempt')) || store?.attempts.find(item => item.moduleId === moduleId);
  const mission = store?.missions.find(item => item.id === missionId);
  const module = store?.modules.find(item => item.id === moduleId);

  async function retryEvaluation() {
    if (!store || !attempt || !mission || !module) return;
    setRetrying(true); setRetryError('');
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || '';
      const history = attempt.conversation.map(turn => ({ role: turn.role === 'customer' ? 'assistant' as const : 'user' as const, text: turn.text }));
      const response = await fetch(`${base}/api/cloudtwin/challenge/evaluate`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': localStorage.getItem('language-tutor-api-key') || '' }, body: JSON.stringify({ mission, module, history, userId: store.profile.id, sessionId: attempt.sessionId }) });
      const result: EvaluationResponse | null = await response.json().catch(() => null);
      if (!response.ok || !result?.evaluation) throw new Error((result as any)?.message || '评分生成失败，请重新生成。');
      const completed: TrainingSessionResult = { ...attempt, completedAt: new Date().toISOString(), evaluation: result.evaluation, overallScore: result.overallScore, resultStatus: result.resultStatus, evaluationStatus: 'COMPLETED', evaluationError: undefined };
      persistAttempt({ ...store, attempts: store.attempts.filter(item => item.sessionId !== attempt.sessionId) }, completed);
      router.refresh();
    } catch (error) { setRetryError((error as Error).message); }
    finally { setRetrying(false); }
  }

  if (!store) return <p className="p-10 text-center">正在加载评价…</p>;
  if (!attempt) return <p className="p-10 text-center">没有找到评价结果。</p>;
  if (attempt.evaluationStatus !== 'COMPLETED' || !attempt.evaluation) return <div className="mx-auto max-w-2xl px-5 py-16"><section className="rounded-3xl border bg-card p-8 text-center"><p className="text-sm font-bold text-destructive">评价失败</p><h1 className="mt-2 text-2xl font-black">评分生成失败，请重新生成</h1><p className="mt-3 text-sm text-muted-foreground">{attempt.evaluationError || '技术错误不会作为 0 分记录。'}</p>{retryError && <p className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{retryError}</p>}<button onClick={retryEvaluation} disabled={retrying} className="mt-6 rounded-xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-50">{retrying ? '正在重新生成…' : '重新生成评价'}</button><div className="mt-5"><Link href={`/missions/${missionId}/modules/${moduleId}/challenge`} className="text-sm text-muted-foreground">返回客户实战</Link></div></section></div>;

  const evaluation = attempt.evaluation;
  const finalSimulation = module?.kind === 'full-simulation';
  return <div className="mx-auto max-w-4xl px-5 py-10">
    <div className={`rounded-3xl p-7 text-white ${attempt.resultStatus === 'PASSED' ? 'bg-emerald-600' : 'bg-amber-600'}`}>
      <p className="text-sm font-bold">{statusLabels[attempt.resultStatus!]}</p>
      <h1 className="mt-2 text-3xl font-black">{finalSimulation ? '最终能力报告' : '训练评价'}</h1>
      <p className="mt-3 text-4xl font-black">{evaluation.overallScore} <span className="text-lg font-semibold opacity-80">/ 100</span></p>
      <p className="mt-2 opacity-85">最终结果由程序阈值判定，不采用模型的通过/失败描述。</p>
    </div>
    <div className="mt-7 grid gap-5 md:grid-cols-2"><section className="space-y-4 rounded-2xl border bg-card p-6"><h2 className="text-lg font-bold">岗位能力</h2><Score label="任务完成度" value={evaluation.jobCapability.taskCompletion}/><Score label="专业准确性" value={evaluation.jobCapability.professionalAccuracy}/><Score label="客户应对" value={evaluation.jobCapability.customerHandling}/></section><section className="space-y-4 rounded-2xl border bg-card p-6"><h2 className="text-lg font-bold">语言能力</h2><Score label="专业词汇" value={evaluation.language.professionalVocabulary}/><Score label="流利度" value={evaluation.language.fluency}/><Score label="语法" value={evaluation.language.grammar}/></section></div>
    <div className="mt-5 grid gap-5 md:grid-cols-2"><section className="rounded-2xl border bg-card p-6"><h2 className="font-bold">优势</h2><ul className="mt-3 space-y-2 text-sm">{evaluation.strengths.map(item => <li key={item}>✓ {item}</li>)}</ul><h2 className="mt-5 font-bold">需要改进</h2><ul className="mt-3 space-y-2 text-sm">{evaluation.improvements.map(item => <li key={item}>• {item}</li>)}</ul></section><section className="rounded-2xl border bg-card p-6"><h2 className="font-bold">遗漏的关键点</h2><ul className="mt-3 space-y-2 text-sm">{evaluation.missedKeyPoints.map(item => <li key={item}>• {item}</li>)}</ul><h2 className="mt-5 font-bold">更专业的表达</h2>{evaluation.betterExpressions.map((item, index) => <div key={index} className="mt-3 text-sm"><p className="line-through text-muted-foreground">{item.original}</p><p className="font-semibold text-primary">{item.improved}</p><p className="text-xs text-muted-foreground">{item.explanation}</p></div>)}</section></div>
    {evaluation.comparison && <section className="mt-5 rounded-2xl border bg-card p-6"><h2 className="font-bold">相比上一次陪练</h2><p className="mt-2 text-2xl font-black text-primary">{evaluation.comparison.overallScoreChange >= 0 ? '+' : ''}{evaluation.comparison.overallScoreChange} 分</p>{evaluation.progressSummary && <p className="mt-3 text-sm text-muted-foreground">{evaluation.progressSummary}</p>}<div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 md:grid-cols-3">{Object.entries({任务完成度:evaluation.comparison.dimensions.taskCompletion,专业准确性:evaluation.comparison.dimensions.professionalAccuracy,客户应对:evaluation.comparison.dimensions.customerHandling,专业词汇:evaluation.comparison.dimensions.professionalVocabulary,流利度:evaluation.comparison.dimensions.fluency,语法:evaluation.comparison.dimensions.grammar}).map(([label,value])=><p key={label} className="rounded-lg bg-secondary px-3 py-2">{label} <strong className="float-right">{value >= 0 ? '+' : ''}{value}</strong></p>)}</div></section>}
    {!!evaluation.nextTrainingFocus?.length && <section className="mt-5 rounded-2xl border bg-card p-6"><h2 className="font-bold">下一次训练重点</h2><ul className="mt-3 space-y-2 text-sm">{evaluation.nextTrainingFocus.map(item=><li key={item}>• {item}</li>)}</ul></section>}
    {evaluation.summary && <section className="mt-5 rounded-2xl border bg-card p-6"><h2 className="font-bold">总结</h2><p className="mt-3 text-sm text-muted-foreground">{evaluation.summary}</p></section>}
    <div className="mt-7 flex flex-wrap gap-3">{attempt.resultStatus !== 'PASSED' && <><Link href={`/missions/${missionId}/modules/${moduleId}/challenge`} className="rounded-xl bg-primary px-5 py-3 font-bold text-white">再次练习</Link><Link href={`/missions/${missionId}/modules/${moduleId}/coach`} className="rounded-xl border px-5 py-3 font-bold">返回 Coach</Link></>}<Link href={`/missions/${missionId}`} className="rounded-xl border px-5 py-3 font-bold">返回训练计划</Link></div>
  </div>;
}
