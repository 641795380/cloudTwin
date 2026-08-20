'use client';
import Link from 'next/link';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';
export function ModuleDetailContainer({ missionId, moduleId }: { missionId: string; moduleId: string }) {
  const { store } = useCloudTwinStore();
  const module = store?.modules.find(m => m.id === moduleId && m.missionId === missionId);
  if (!store) return <p className="p-10 text-center">正在加载…</p>;
  if (!module) return <p className="p-10 text-center">模块不存在。</p>;
  return <div className="px-4 py-6">
    <Link href={`/missions/${missionId}`} className="text-sm text-muted-foreground">← 返回训练计划</Link>
    <p className="mt-6 text-xs font-bold tracking-widest text-accent-foreground">模块 {module.order}</p>
    <h1 className="mt-2 text-2xl font-black leading-snug">{module.title}</h1>
    <p className="mt-3 text-sm text-muted-foreground">{module.description}</p>
    <div className="mt-6 space-y-4">
      <section className="rounded-2xl border bg-card/70 p-5"><h2 className="font-bold">学习目标</h2><ul className="mt-3 space-y-2 text-sm">{module.learningObjectives.map(x => <li key={x}>✓ {x}</li>)}</ul></section>
      <section className="rounded-2xl border bg-card/70 p-5"><h2 className="font-bold">关键能力点</h2><ul className="mt-3 space-y-2 text-sm">{module.keyPoints.map(x => <li key={x}>• {x}</li>)}</ul></section>
    </div>
    <div className="mt-6 grid gap-3">
      <Link href={`/missions/${missionId}/modules/${moduleId}/coach`} className="rounded-xl border border-border/70 bg-card/60 px-5 py-3 text-center font-bold hover:border-primary">跟教练学习</Link>
      <Link href={`/missions/${missionId}/modules/${moduleId}/challenge`} className="rounded-xl cta-gradient px-5 py-3 text-center font-bold">直接开始实战</Link>
    </div>
  </div>;
}
