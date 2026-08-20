'use client';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Plus, Target } from 'lucide-react';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';

export function MissionListContainer() {
  const { store } = useCloudTwinStore();
  if (!store) return <div className="p-10 text-center text-muted-foreground">正在加载任务…</div>;
  const active = store.missions.find(m => m.status === 'active');
  const modules = active ? store.modules.filter(m => m.missionId === active.id).sort((a, b) => a.order - b.order) : [];
  const next = modules.find(m => m.status !== 'passed');
  return <div className="space-y-8 px-4 py-6">
    <section className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-accent-foreground">你好，{store.profile.name}</p>
        <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight"><span className="brand-gradient-text">为真实对话</span><br />做好准备。</h1>
        <p className="mt-2 text-sm text-muted-foreground">围绕工作任务训练，在关键场合自信表达。</p>
      </div>
      <Link href="/missions/new" className="inline-flex w-full items-center justify-center gap-2 rounded-xl cta-gradient px-5 py-3 font-semibold"><Plus className="size-4" />新建任务</Link>
    </section>
    {active ? <section>
      <p className="mb-3 text-xs font-bold tracking-widest text-muted-foreground">当前任务</p>
      <div className="rounded-3xl hero-gradient p-5 shadow-lg">
        <h2 className="text-xl font-bold">{active.title}</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 rounded-full tag-chip px-2.5 py-1"><CalendarDays className="size-3.5" />{active.deadline || '未设置截止日期'}</span>
          <span className="rounded-full tag-chip px-2.5 py-1">{active.meetingType || '待确认会议类型'}</span>
        </div>
        <div className="mt-5 rounded-2xl bg-black/20 p-4">
          <p className="text-xs text-muted-foreground">下一项训练</p>
          <p className="mt-1 font-semibold">{next?.title || '所有模块已完成'}</p>
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">任务就绪度</span><strong className="text-accent-foreground">{active.progress}%</strong></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full cta-gradient" style={{ width: `${active.progress}%` }} /></div>
        </div>
        <Link href={`/missions/${active.id}`} className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/30 px-4 py-2.5 font-semibold hover:bg-secondary">继续训练 <ArrowRight className="size-4" /></Link>
      </div>
    </section> : <div className="rounded-3xl border border-dashed p-10 text-center"><Target className="mx-auto size-8 text-primary" /><h2 className="mt-3 font-bold">还没有任务</h2><p className="mt-1 text-sm text-muted-foreground">点击上方按钮，创建你的第一个训练任务。</p></div>}
    {store.missions.length > 1 && <section>
      <p className="mb-3 text-xs font-bold tracking-widest text-muted-foreground">其他任务</p>
      <div className="space-y-3">{store.missions.filter(m => m.id !== active?.id).map(m => <Link key={m.id} href={`/missions/${m.id}`} className="block rounded-2xl border bg-card/70 p-4 transition hover:border-primary"><h3 className="font-bold">{m.title}</h3><p className="mt-1.5 text-sm text-muted-foreground">就绪度 {m.progress}%</p></Link>)}</div>
    </section>}
  </div>;
}
