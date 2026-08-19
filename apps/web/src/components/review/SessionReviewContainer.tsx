'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';

const Score = ({ label, value }: { label: string; value: number }) => <div><div className="flex justify-between text-sm"><span>{label}</span><strong>{value}</strong></div><div className="mt-1 h-2 rounded bg-secondary"><div className="h-full rounded bg-primary" style={{ width: `${value}%` }} /></div></div>;

export function SessionReviewContainer({ missionId, moduleId }: { missionId: string; moduleId: string }) {
  const params = useSearchParams();
  const { store } = useCloudTwinStore();
  const attempt = store?.attempts.find(a => a.id === params.get('attempt')) || store?.attempts.find(a => a.moduleId === moduleId);
  const mission = store?.missions.find(item => item.id === missionId);
  const module = store?.modules.find(item => item.id === moduleId);
  if (!store) return <p className="p-10 text-center">正在加载评价…</p>;
  if (!attempt) return <p className="p-10 text-center">没有找到评价结果。</p>;
  const e = attempt.evaluation;
  const isFinal = module?.kind === 'full-simulation';
  const ready = isFinal ? attempt.passed && (mission?.progress || 0) >= 80 : attempt.passed;
  return <div className="mx-auto max-w-4xl px-5 py-10">
    <div className={`rounded-3xl p-7 text-white ${ready ? 'bg-emerald-600' : 'bg-amber-600'}`}>
      <p className="text-sm font-bold">{isFinal ? (ready ? 'READY ✓' : 'NEEDS REVIEW') : (ready ? 'MODULE PASSED ✓' : 'REVIEW RECOMMENDED')}</p>
      <h1 className="mt-2 text-3xl font-black">{isFinal ? 'Final Readiness Report' : 'Session Review'}</h1>
      <p className="mt-2 opacity-85">{isFinal ? '综合完整客户会议表现与任务进度生成最终就绪结论。' : '最终结果由程序阈值判定，不采用模型的 pass/fail 描述。'}</p>
    </div>
    <div className="mt-7 grid gap-5 md:grid-cols-2"><section className="space-y-4 rounded-2xl border bg-card p-6"><h2 className="text-lg font-bold">Job Capability</h2><Score label="Task Completion" value={e.taskCompletion}/><Score label="Professional Accuracy" value={e.professionalAccuracy}/><Score label="Customer Handling" value={e.customerHandling}/></section><section className="space-y-4 rounded-2xl border bg-card p-6"><h2 className="text-lg font-bold">Language</h2><Score label="Professional Vocabulary" value={e.professionalVocabulary}/><Score label="Fluency" value={e.fluency}/><Score label="Grammar" value={e.grammar}/></section></div>
    <div className="mt-5 grid gap-5 md:grid-cols-2"><section className="rounded-2xl border bg-card p-6"><h2 className="font-bold">{isFinal ? 'Strong Areas' : '优势'}</h2><ul className="mt-3 space-y-2 text-sm">{e.strengths.map(x => <li key={x}>✓ {x}</li>)}</ul><h2 className="mt-5 font-bold">{isFinal ? 'Needs Attention' : '需要改进'}</h2><ul className="mt-3 space-y-2 text-sm">{e.improvements.map(x => <li key={x}>• {x}</li>)}</ul></section><section className="rounded-2xl border bg-card p-6"><h2 className="font-bold">遗漏的关键点</h2><ul className="mt-3 space-y-2 text-sm">{e.keyPoints.missing.map(x => <li key={x}>• {x}</li>)}</ul><h2 className="mt-5 font-bold">更专业的表达</h2>{e.betterExpressions.map((x, i) => <div key={i} className="mt-3 text-sm"><p className="line-through text-muted-foreground">{x.original}</p><p className="font-semibold text-primary">{x.better}</p><p className="text-xs text-muted-foreground">{x.reason}</p></div>)}</section></div>
    <div className="mt-7 flex flex-wrap gap-3">{!ready && <><Link href={`/missions/${missionId}/modules/${moduleId}/challenge`} className="rounded-xl bg-primary px-5 py-3 font-bold text-white">再次练习</Link><Link href={`/missions/${missionId}/modules/${moduleId}/coach`} className="rounded-xl border px-5 py-3 font-bold">返回 Coach</Link></>}<Link href={`/missions/${missionId}`} className="rounded-xl border px-5 py-3 font-bold">返回 Training Plan</Link></div>
  </div>;
}
