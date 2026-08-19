'use client';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Plus, Target } from 'lucide-react';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';

export function MissionListContainer() {
  const { store } = useCloudTwinStore();
  if (!store) return <div className="p-10 text-center text-muted-foreground">正在加载 Missions…</div>;
  const active = store.missions.find(m => m.status === 'active');
  const modules = active ? store.modules.filter(m => m.missionId === active.id).sort((a,b) => a.order-b.order) : [];
  const next = modules.find(m => m.status !== 'passed');
  return <div className="mx-auto max-w-6xl px-5 py-10 space-y-10">
    <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold text-primary">下午好，{store.profile.name}</p><h1 className="mt-2 text-4xl font-black tracking-tight">为真实对话做好准备。</h1><p className="mt-2 text-muted-foreground">围绕工作任务训练，在关键场合自信表达。</p></div><Link href="/missions/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white"><Plus className="size-4"/>新建 Mission</Link></section>
    {active ? <section><p className="mb-3 text-xs font-bold tracking-widest text-muted-foreground">当前 MISSION</p><div className="rounded-3xl border bg-card p-7 shadow-sm"><div className="flex flex-col gap-7 md:flex-row md:items-center md:justify-between"><div><h2 className="text-2xl font-bold">{active.title}</h2><div className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground"><span className="flex items-center gap-1"><CalendarDays className="size-4"/>{active.deadline || '未设置截止日期'}</span><span>{active.meetingType || '待确认会议类型'}</span></div><div className="mt-6"><p className="text-xs text-muted-foreground">下一项训练</p><p className="mt-1 font-semibold">{next?.title || '所有 Module 已完成'}</p></div></div><div className="min-w-60"><div className="flex justify-between text-sm"><span>Mission Readiness</span><strong>{active.progress}%</strong></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width:`${active.progress}%`}}/></div><Link href={`/missions/${active.id}`} className="mt-5 flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-semibold hover:bg-secondary">继续训练 <ArrowRight className="size-4"/></Link></div></div></div></section> : <div className="rounded-3xl border border-dashed p-12 text-center"><Target className="mx-auto size-8 text-primary"/><h2 className="mt-3 font-bold">还没有 Mission</h2></div>}
    {store.missions.length > 1 && <section><p className="mb-3 text-xs font-bold tracking-widest text-muted-foreground">其他 MISSIONS</p><div className="grid gap-4 md:grid-cols-2">{store.missions.filter(m => m.id !== active?.id).map(m => <Link key={m.id} href={`/missions/${m.id}`} className="rounded-2xl border bg-card p-5 hover:border-primary"><h3 className="font-bold">{m.title}</h3><p className="mt-2 text-sm text-muted-foreground">Readiness {m.progress}%</p></Link>)}</div></section>}
  </div>;
}
