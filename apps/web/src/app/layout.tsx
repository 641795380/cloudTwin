import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import { ThemeProvider } from '../components/theme-provider';
import { EmbeddedMode } from '../components/cloudtwin/EmbeddedMode';

export const metadata: Metadata = {
  title: 'CloudTwin — AI 任务式语言训练',
  description:
    '面向企业国际业务场景的 AI 任务式语言训练平台。',
  icons: {
    icon: '/favicon.png',
    apple: '/apple-icon.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className="h-full font-sans">
      <body className="h-full font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          disableTransitionOnChange
          storageKey="tutor-theme"
        >
          <EmbeddedMode />
          <div className="phone-stage">
            <div className="phone-shell">
              <div className="phone-screen">{children}</div>
            </div>
          </div>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
