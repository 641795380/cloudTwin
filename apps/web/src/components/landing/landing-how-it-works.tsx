'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { KeyRound, Mic, BrainCircuit, BarChart3 } from 'lucide-react';

const steps = [
  {
    number: '01',
    icon: <KeyRound className="h-6 w-6" />,
    title: '添加 Qwen API Key',
    description:
      '在阿里云百炼创建 API Key，并粘贴到会话设置中。Key 仅保存在浏览器并用于 Qwen 请求。',
    accent: 'from-violet-500 to-purple-600',
    detail: (
      <div className="mt-4 glass rounded-2xl px-4 py-3 border border-border/40 font-mono text-xs text-muted-foreground">
        <span className="text-primary">API_KEY</span> = <span className="text-emerald-400">sk-••••••••••••••••••</span>
        <span className="animate-pulse ml-1 text-foreground">|</span>
      </div>
    ),
  },
  {
    number: '02',
    icon: <Mic className="h-6 w-6" />,
    title: '选择模式与场景',
    description:
      '选择 IELTS、商务英语或日常对话，设置练习场景和偏好的 AI 声音后即可开始。',
    accent: 'from-blue-500 to-cyan-500',
    detail: (
      <div className="mt-4 flex flex-wrap gap-2">
        {['🎓 IELTS Speaking', '💼 Business English', '💬 Casual Chat'].map((m) => (
          <span
            key={m}
            className="glass rounded-xl px-3 py-1.5 border border-border/40 text-xs font-semibold"
          >
            {m}
          </span>
        ))}
      </div>
    ),
  },
  {
    number: '03',
    icon: <BrainCircuit className="h-6 w-6" />,
    title: '开始真实对话',
    description:
      '自然开口即可。Qwen AI 会理解并回复，同时提供语法和发音建议。',
    accent: 'from-emerald-500 to-teal-500',
    detail: (
      <div className="mt-4 space-y-2">
        <div className="flex gap-2 items-start">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
          <span className="text-xs text-muted-foreground">✓ 对话内实时语法纠正</span>
        </div>
        <div className="flex gap-2 items-start">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
          <span className="text-xs text-muted-foreground">✓ 可点击播放的发音提示</span>
        </div>
        <div className="flex gap-2 items-start">
          <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 flex-shrink-0" />
          <span className="text-xs text-muted-foreground">✓ 结合上下文的词汇建议</span>
        </div>
      </div>
    ),
  },
  {
    number: '04',
    icon: <BarChart3 className="h-6 w-6" />,
    title: '查看练习表现',
    description:
      '会话结束后查看 AI 生成的报告，包括流利度、语法准确度、词汇范围和 IELTS 分数预估。',
    accent: 'from-orange-500 to-amber-500',
    detail: (
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: '分数', val: '7.0', icon: '🏆' },
          { label: '流利度', val: '82%', icon: '🎙️' },
          { label: '语法', val: '75%', icon: '📝' },
        ].map((s) => (
          <div
            key={s.label}
            className="glass rounded-2xl p-2.5 border border-border/40 text-center"
          >
            <div className="text-base mb-0.5">{s.icon}</div>
            <div className="font-bold text-sm font-outfit">{s.val}</div>
            <div className="text-[10px] text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
    ),
  },
];

export function LandingHowItWorks() {
  return (
    <section id="how-it-works" className="relative py-28 px-4 overflow-hidden">
      {/* Background accent */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse at 20% 60%, hsl(262 88% 68% / 0.07) 0%, transparent 60%)',
        }}
      />

      <div className="container mx-auto max-w-5xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-20"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-primary/20 text-primary text-xs font-semibold tracking-widest uppercase font-outfit mb-5">
            使用方法
          </div>
          <h2 className="text-4xl sm:text-5xl font-black font-outfit tracking-tight mb-4">
            只需四步，{' '}
            <span className="gradient-text">开始口语练习</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            无需复杂配置，用你的声音直接与 AI 开始练习。
          </p>
        </motion.div>

        {/* Steps — alternating zig-zag */}
        <div className="space-y-14">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, x: i % 2 === 0 ? -40 : 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col ${
                i % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
              } items-center gap-10`}
            >
              {/* Content side */}
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <span
                    className="text-6xl font-black font-outfit tracking-tighter opacity-10"
                    aria-hidden="true"
                  >
                    {step.number}
                  </span>
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br ${step.accent} text-white shadow-lg`}
                  >
                    {step.icon}
                  </div>
                </div>
                <h3 className="text-2xl font-bold font-outfit mb-3">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed max-w-sm">{step.description}</p>
              </div>

              {/* Visual side */}
              <div className="flex-1 w-full">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="glass-strong rounded-3xl border border-border/50 p-6 gradient-border shadow-xl shadow-black/10"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${step.accent} text-white`}
                    >
                      {step.icon}
                    </div>
                    <span className="font-semibold text-sm">{step.title}</span>
                  </div>
                  {step.detail}
                </motion.div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
