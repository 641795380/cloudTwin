'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveDraft } from '@/lib/cloudtwin/storage';

export function NewMissionContainer() {
  const router = useRouter(); const [text,setText]=useState(''); const [key,setKey]=useState(''); const [loading,setLoading]=useState(false); const [error,setError]=useState('');
  useEffect(()=>setKey(localStorage.getItem('language-tutor-api-key') || process.env.NEXT_PUBLIC_QWEN_API_KEY || ''),[]);
  async function submit(e: React.FormEvent) { e.preventDefault(); setError(''); if(!text.trim()||!key.trim()) {setError('请输入工作需求并配置 Qwen API Key。');return;} setLoading(true);
    try { localStorage.setItem('language-tutor-api-key',key.trim()); const base=process.env.NEXT_PUBLIC_API_URL||''; const res=await fetch(`${base}/api/cloudtwin/missions/analyze`,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key.trim()},body:JSON.stringify({rawRequirement:text})}); const data=await res.json(); if(!res.ok) throw new Error(data.message||'Mission 分析失败'); saveDraft(data); router.push('/missions/new/confirm'); } catch(e){setError((e as Error).message);} finally{setLoading(false);}
  }
  return <div className="mx-auto max-w-3xl px-5 py-14"><p className="text-sm font-semibold text-primary">NEW MISSION</p><h1 className="mt-2 text-4xl font-black">你正在为什么做准备？</h1><p className="mt-3 text-muted-foreground">告诉 CloudTwin 你即将完成的工作任务，支持中文或英文。</p><form onSubmit={submit} className="mt-8 space-y-5"><textarea value={text} onChange={e=>setText(e.target.value)} rows={8} className="w-full rounded-2xl border bg-card p-5 outline-none focus:ring-2 focus:ring-primary" placeholder="例如：下周三我要和一个印尼零售客户开英文技术会议，我作为 SA 介绍 ECS 弹性伸缩方案……"/><div><label className="text-sm font-semibold">Qwen API Key</label><input type="password" value={key} onChange={e=>setKey(e.target.value)} className="mt-2 w-full rounded-xl border bg-card px-4 py-3" placeholder="sk-..."/></div>{error&&<p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}<button disabled={loading} className="w-full rounded-xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-50">{loading?'AI 正在分析 Mission…':'分析我的 Mission'}</button></form></div>;
}
