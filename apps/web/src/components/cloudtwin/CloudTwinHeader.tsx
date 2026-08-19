'use client';
import Link from 'next/link';
import { BriefcaseBusiness, KeyRound } from 'lucide-react';
import { resetCloudTwinStore } from '@/lib/cloudtwin/storage';

export function CloudTwinHeader() {
  return <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
      <Link href="/" className="flex items-center gap-3 font-black text-lg"><span className="grid size-9 place-items-center rounded-xl bg-primary text-white"><BriefcaseBusiness className="size-5" /></span>CloudTwin</Link>
      <nav className="flex items-center gap-5 text-sm"><Link href="/" className="text-muted-foreground hover:text-foreground">我的 Missions</Link><Link href="/missions/new" className="font-semibold text-primary">+ 新建 Mission</Link><button onClick={()=>{if(confirm('确认恢复演示数据？当前本地 Missions 和训练记录将被覆盖。'))resetCloudTwinStore()}} className="hidden text-xs text-muted-foreground hover:text-foreground md:inline">重置演示数据</button><span className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground"><KeyRound className="size-3"/> 本地 API Key</span></nav>
    </div>
  </header>;
}
