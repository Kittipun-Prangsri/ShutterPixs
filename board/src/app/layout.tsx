import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import { Header } from '@/components/Header';
import './globals.css';

const thai = Noto_Sans_Thai({ subsets: ['thai', 'latin'], variable: '--font-thai', display: 'swap' });
export const metadata: Metadata = { title: { default: 'ShutterPixs — ชุมชนช่างภาพ', template: '%s · ShutterPixs' }, description: 'บอร์ดชุมชนคนรักการถ่ายภาพ พร้อมระบบจองช่างภาพ' };

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning className={thai.variable}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-dvh antialiased">
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-muted">© ShutterPixs · ชุมชนช่างภาพ</footer>
      </body>
    </html>
  );
}
