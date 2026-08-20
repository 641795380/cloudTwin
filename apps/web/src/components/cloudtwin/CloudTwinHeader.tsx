'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, MoreHorizontal, Plus } from 'lucide-react';
import { resetCloudTwinStore } from '@/lib/cloudtwin/storage';

export function CloudTwinHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  return <header className="sticky top-0 z-40 border-b border-border/50 bg-[#1c1542]/80 backdrop-blur">
    <div className="flex h-14 items-center justify-between px-4">
      <Link href="/" className="flex items-center gap-2.5 text-base font-black">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl cta-gradient"><BriefcaseBusiness className="size-4" /></span>
        <span className="brand-gradient-text">CloudTwin</span>
      </Link>
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/" className="rounded-lg px-2.5 py-1.5 text-muted-foreground hover:text-foreground">任务</Link>
        <Link href="/missions/new" className="flex items-center gap-1 rounded-lg tag-chip px-2.5 py-1.5 font-semibold"><Plus className="size-3.5" />新建</Link>
        <div className="relative" ref={menuRef}>
          <button aria-label="更多操作" onClick={() => setMenuOpen(open => !open)} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"><MoreHorizontal className="size-4" /></button>
          {menuOpen && <div className="absolute right-0 top-10 z-50 w-40 rounded-xl border bg-popover p-1 shadow-xl">
            <button onClick={() => { setMenuOpen(false); if (confirm('确认恢复演示数据？当前本地任务和训练记录将被覆盖。')) resetCloudTwinStore(); }} className="w-full rounded-lg px-3 py-2 text-left text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">重置演示数据</button>
          </div>}
        </div>
      </nav>
    </div>
  </header>;
}
