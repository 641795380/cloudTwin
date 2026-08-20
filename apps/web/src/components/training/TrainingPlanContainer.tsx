'use client';
import Link from 'next/link';
import { useCloudTwinStore } from '@/hooks/useCloudTwinStore';
const statusLabel = { locked: '未解锁', available: '可开始', learning: '学习中', passed: '已通过 ✓', review: '建议复习' };
export function TrainingPlanContainer({ missionId }: { missionId: string }) {
  const { store } = useCloudTwinStore();
  if (!store) return <p className="p-10 text-center">正在加载…</p>;
  const mission = store.missions.find(m => m.id === missionId);
  if (!mission) return <p className="p-10 text-center">任务不存在。</p>;
  const modules = store.modules.filter(m => m.missionId === missionId).sort((a, b) => a.order - b.order);
  const notice = store.planNotices.find(n => n.missionId === missionId);
  return <div className="px-4 py-6">
    <Link href="/" className="text-sm text-muted-foreground">← 我的任务</Link>
    {notice && <div className="mt-4 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm"><strong>训练计划已更新</strong><p className="mt-1 text-muted-foreground">{notice.message}</p></div>}
    <div className="mt-5 rounded-3xl hero-gradient p-6">
      <p className="text-xs font-bold tracking-widest text-accent-foreground">训练计划</p>
      <h1 className="mt-2 text-2xl font-black leading-snug">{mission.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{mission.userRole} · {mission.customerRegion || '地区待确认'} · {mission.deadline || '无截止日期'}</p>
      <div className="mt-5 h-2.5 rounded-full bg-black/30"><div className="h-full rounded-full cta-gradient" style={{ width: `${mission.progress}%` }} /></div>
    </div>
    <div className="mt-6 space-y-3">{modules.map(m => <Link key={m.id} href={`/missions/${missionId}/modules/${m.id}`} className={`flex items-start gap-3.5 rounded-2xl border bg-card/70 p-4 transition hover:border-primary ${m.status === 'locked' ? 'opacity-60' : ''}`}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full tag-chip text-sm font-bold">{m.order}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{m.title}</h2>{m.priority !== 'normal' && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-accent-foreground">{m.priority === 'high' ? '高优先级' : '推荐'}</span>}</div>
        <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
        <p className="mt-2 text-xs text-muted-foreground">{m.estimatedMinutes} 分钟 · {statusLabel[m.status]}</p>
      </div>
    </Link>)}</div>
  </div>;
}
