import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { MapPin, Clock } from 'lucide-react';
import { db } from '@/db';
import { invitations } from '@/db/schema';
import { thaiDate } from '@/lib/wedding';
import { themeClass } from '@/lib/invitations';
import { RsvpForm } from '@/components/RsvpForm';
export const dynamic = 'force-dynamic';
const get = async (slug: string) => (await db.select().from(invitations).where(eq(invitations.slug, slug.slice(0, 40))).limit(1))[0];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = await get((await params).slug);
  if (!i) return { title: 'ไม่พบการ์ด', robots: { index: false } };
  return { title: `${i.groom} & ${i.bride}`, description: `ขอเรียนเชิญร่วมงานแต่ง ${thaiDate(i.eventDate)} ณ ${i.venue}`, robots: { index: false, follow: false } };
}

export default async function Card({ params }: { params: Promise<{ slug: string }> }) {
  const i = await get((await params).slug); if (!i) notFound();
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <article className={`rounded-3xl bg-gradient-to-b p-10 text-center shadow-lg ${themeClass(i.theme)}`}>
        <p className="text-sm tracking-widest opacity-70">ขอเรียนเชิญร่วมเป็นเกียรติในงานมงคลสมรส</p>
        <h1 className="my-6 text-4xl font-extrabold leading-tight">{i.groom}<br /><span className="text-xl font-normal opacity-60">&amp;</span><br />{i.bride}</h1>
        <p className="text-lg font-semibold">{thaiDate(i.eventDate)}</p>
        {i.eventTime && <p className="mt-1 flex items-center justify-center gap-1.5"><Clock className="size-4" />เวลา {i.eventTime} น.</p>}
        <p className="mt-3 flex items-center justify-center gap-1.5"><MapPin className="size-4" />{i.venue}</p>
        {i.message && <p className="mt-6 whitespace-pre-line text-sm opacity-80">{i.message}</p>}
        {i.mapUrl && <a href={i.mapUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-6 inline-block rounded-full border border-current px-5 py-2 text-sm font-semibold">เปิดแผนที่</a>}
      </article>
      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold">ตอบรับการเข้าร่วมงาน</h2>
        {i.rsvpOpen ? <RsvpForm slug={i.slug} /> : <p className="text-sm text-muted">ปิดรับการตอบรับแล้ว</p>}
      </section>
    </div>
  );
}
