import { LandingHero } from '@/components/landing/landing-hero';
import { LandingFeatures } from '@/components/landing/landing-features';
import { LandingHowItWorks } from '@/components/landing/landing-how-it-works';
import { LandingCta } from '@/components/landing/landing-cta';
import { LandingNav } from '@/components/landing/landing-nav';
import { LandingFooter } from '@/components/landing/landing-footer';

export const metadata = {
  title: 'Axiom Tutor — AI 口语陪练',
  description:
    '无需安装的 AI 口语陪练，支持 IELTS、商务英语和日常对话练习，由 Qwen AI 提供能力。',
};

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Ambient background */}
      <div className="bg-mesh" aria-hidden="true" />

      <LandingNav />

      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingHowItWorks />
        <LandingCta />
      </main>

      <LandingFooter />
    </div>
  );
}
