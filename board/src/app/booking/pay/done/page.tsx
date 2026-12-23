import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CheckCircle2, Circle, Clock, FileText, Phone } from 'lucide-react';
import { baht } from '@/lib/format';
import { bookingMoney } from '@/lib/payments';
import { canPay } from '@/lib/payaccess';
import { site } from '@/lib/site';
import { thaiDate } from '@/lib/docs';
export const metadata = { title: 'ส่งสลิปแล้ว', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Landing page after a slip is submitted: what happens next, plus the documents and contact options. */
export default async function PayDone({ searchParams }: { searchParams: Promise<{ id?: string; t?: string }> }) {
  const sp = await searchParams;
  const id = (sp.id ?? '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase().slice(0, 30), t = (sp.t ?? '').slice(0, 600);
  if (!id || !(await canPay(id, t))) redirect('/booking/pay');
  const m = await bookingMoney(id); if (!m) notFound();
  const b = m.booking, last = m.payments[m.payments.length - 1];
  if (!last) redirect(`/booking/pay?id=${id}&t=${encodeURIComponent(t)}`);
  const q = `id=${id}&t=${encodeURIComponent(t)}`, confirmed = last.status === 'confirmed', rejected = last.status === 'rejected';
  const steps: [string, string, 'done' | 'now' | 'todo'][] = [
    ['ส่งสลิปแล้ว', `ได้รับยอด ${baht(last.amount)} เรียบร้อย`, 'done'],
    ['ทีมงานตรวจสอบสลิป', 'โดยปกติใช้เวลาไม่นาน เราจะแจ้งผลให้ทราบ', confirmed ? 'done' : rejected ? 'todo' : 'now'],
    ['ยืนยันคิววันงาน', `วัน${thaiDate(b.eventDate, true)}`, confirmed ? 'done' : 'todo'],
  ];
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <header className="card space-y-2 p-8 text-center">
        <CheckCircle2 className="mx-auto size-14 text-ok" aria-hidden />
        <h1 className="text-2xl font-extrabold">{confirmed ? 'ยืนยันการชำระเงินแล้ว' : rejected ? 'สลิปยังไม่ผ่านการตรวจสอบ' : 'ส่งสลิปเรียบร้อยแล้ว'}</h1>
        <p className="text-muted">{confirmed ? 'ขอบคุณครับ คิวของคุณได้รับการยืนยันแล้ว' : rejected ? `${last.note ? `เหตุผล: ${last.note}. ` : ''}กรุณาส่งสลิปใหม่หรือติดต่อทีมงาน` : 'ขอบคุณครับ ทีมงานจะตรวจสอบและยืนยันคิวให้เร็วที่สุด'}</p>
        <p className="font-mono text-sm text-muted">{b.id} · {m.pkg}</p>
      </header>

      <section aria-labelledby="next-h" className="card p-5">
        <h2 id="next-h" className="mb-3 font-bold">ขั้นตอนต่อไป</h2>
        <ol className="space-y-3">
          {steps.map(([title, sub, st]) => (
            <li key={title} className="flex gap-3">
              {st === 'done' ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden /> : st === 'now' ? <Clock className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden /> : <Circle className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />}
              <div><p className={`font-semibold ${st === 'todo' ? 'text-muted' : ''}`}>{title}</p><p className="text-sm text-muted">{sub}</p></div>
            </li>))}
        </ol>
        {m.remaining > 0 && (() => { const left = Math.max(0, m.remaining - m.pendingTotal); return (
          <p className="mt-4 rounded-xl bg-surface2 p-3 text-sm">{left > 0
            ? <>ยอดคงเหลือ <b className="text-brand">{baht(left)}</b> ชำระในวันงานหลังเสร็จสิ้นภารกิจ</>
            : <>ยอดที่โอนครอบคลุมราคาเต็มแล้ว ไม่มียอดค้างชำระ (รอทีมงานยืนยันสลิป)</>}</p>); })()}
      </section>

      <section aria-labelledby="doc-h" className="card p-5">
        <h2 id="doc-h" className="mb-3 flex items-center gap-2 font-bold"><FileText className="size-5 text-brand" aria-hidden />เอกสารของคุณ</h2>
        <div className="flex flex-wrap gap-2 text-sm">
          <a href={`/booking/doc?${q}&type=booking`} target="_blank" rel="noopener" className="btn btn-primary">ใบจอง</a>
          <a href={`/booking/doc?${q}&type=quote`} target="_blank" rel="noopener" className="btn btn-ghost">ใบเสนอราคา</a>
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
        <Link href={`/booking/pay?${q}`} className="text-brand underline">{rejected ? 'ส่งสลิปใหม่' : 'กลับหน้าชำระเงิน'}</Link>
        <Link href="/booking/status" className="text-brand underline">เช็กสถานะการจอง</Link>
        <Link href="/" className="text-brand underline">กลับหน้าแรก</Link>
        {site.phone && <a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-brand underline"><Phone className="size-4" aria-hidden />ติดต่อทีมงาน</a>}
      </div>
    </div>
  );
}
