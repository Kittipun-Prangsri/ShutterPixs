import type { Metadata } from 'next';
import { Noto_Sans_Thai, Cormorant_Garamond } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import './globals.css';

const thai = Noto_Sans_Thai({ subsets: ['thai', 'latin'], variable: '--font-thai', display: 'swap' });
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-serif', display: 'swap' });
export const metadata: Metadata = { title: { default: 'ShutterPixs — ชุมชนช่างภาพ', template: '%s · ShutterPixs' }, description: 'บอร์ดชุมชนคนรักการถ่ายภาพ พร้อมระบบจองช่างภาพ' };

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning className={`${thai.variable} ${serif.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-dvh flex-col antialiased">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
