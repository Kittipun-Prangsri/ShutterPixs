import { redirect } from 'next/navigation';
import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages, reviews } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { todayTH } from '@/lib/dates';
import { CancelBooking } from '@/components/CancelBooking';
import { ReviewForm } from '@/components/ReviewForm';
export const metadata = { title: 'การจองของฉัน', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS = {
  pending: ['รอยืนยัน', 'bg-amber-500/15 text-amber-600'], confirmed: ['ยืนยันแล้ว', 'bg-emerald-500/15 text-emerald-600'],
  completed: ['เสร็จสิ้น', 'bg-sky-500/15 text-sky-600'], cancelled: ['ยกเลิก', 'bg-surface2 text-muted'],
} as const;

export default async function MyBookings() {
  const me = await currentUser(); if (!me) redirect('/login?next=/booking/mine');
  const rows = await db.select({ b: bookings, pkg: packages.name, rv: reviews.status }).from(bookings)
    .innerJoin(packages, eq(packages.id, bookings.packageId)).leftJoin(reviews, eq(reviews.bookingId, bookings.id)).where(eq(bookings.userId, me.id)).orderBy(desc(bookings.eventDate)).limit(100);
  const today = todayTH();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">การจองของฉัน</h1>
        <Link href="/booking" className="btn btn-primary !py-2 text-sm">จองคิวใหม่</Link>
      </div>
      <ul className="space-y-3">
        {rows.map(({ b, pkg, rv }) => {
          const [label, cls] = STATUS[b.status];
          const canCancel = (b.status === 'pending' || b.status === 'confirmed') && b.eventDate >= today;
          return (
            <li key={b.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-bold">{pkg}</p><p className="font-mono text-xs text-muted">{b.id}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{label}</span>
              </div>
              <p className="text-sm">งานวันที่ {b.eventDate} · ฿{b.totalPrice.toLocaleString('th-TH')}</p>
              {b.status !== 'cancelled' && <p className="text-xs text-muted">{b.paidAmount >= b.totalPrice ? 'ชำระครบแล้ว' : b.paidAmount > 0 ? `ชำระแล้ว ฿${b.paidAmount.toLocaleString('th-TH')} · คงเหลือ ฿${(b.totalPrice - b.paidAmount).toLocaleString('th-TH')}` : 'ยังไม่ได้ชำระ · ติดต่อช่างภาพเพื่อชำระมัดจำ'}</p>}
              {canCancel && <CancelBooking id={b.id} />}
              {b.status === 'completed' && (rv ? <p className="text-xs text-muted">{rv === 'approved' ? 'รีวิวของคุณแสดงบนเว็บแล้ว ขอบคุณครับ' : 'ส่งรีวิวแล้ว · รอแอดมินตรวจสอบ'}</p> : <ReviewForm bookingId={b.id} />)}
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีการจอง · <Link href="/booking" className="text-brand underline">จองคิวเลย</Link><br /><span className="text-xs">การจองที่ทำก่อนเข้าสู่ระบบจะไม่แสดงที่นี่ ใช้ “เช็คสถานะการจอง” แทน</span></p>}
    </div>
  );
}
