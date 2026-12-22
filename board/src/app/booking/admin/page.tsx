import { notFound } from 'next/navigation';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { bookings } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { baht } from '@/lib/format';
import { setBookingStatus, blockDate, unblockDate } from '../../actions';
import { bookingBlocks } from '@/db/schema';
import { asc, gte } from 'drizzle-orm';
import { todayTH } from '@/lib/dates';
import { Form, Field } from '@/components/Form';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการคิวจอง', robots: { index: false } };
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

export default async function BookingAdmin() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound(); // hide the page's existence from everyone else
  const rows = await db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(200);
  const blocks = await db.select().from(bookingBlocks).where(gte(bookingBlocks.date, todayTH())).orderBy(asc(bookingBlocks.date));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">จัดการคิวจอง</h1>
      <section className="card p-5">
        <h2 className="mb-3 font-bold">ปิดรับวัน (วันหยุด / ติดงานอื่น)</h2>
        <Form action={blockDate} submit="ปิดรับวันนี้" className="flex flex-wrap items-end gap-3">
          <Field label="วันที่"><input name="date" type="date" required min={todayTH()} className="input" /></Field>
          <Field label="เหตุผล (ไม่บังคับ)"><input name="reason" maxLength={100} className="input" /></Field>
        </Form>
        {blocks.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{blocks.map((b) => (
          <li key={b.date}><form action={unblockDate.bind(null, b.date)}><button title="กดเพื่อเปิดรับอีกครั้ง" className="rounded-full bg-surface2 px-3 py-1 text-sm hover:text-red-500">{b.date}{b.reason && ` · ${b.reason}`} ✕</button></form></li>
        ))}</ul>}
      </section>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{['รหัส', 'ลูกค้า', 'งาน', 'วันที่', 'ราคา', 'สถานะ'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t border-line align-top">
                <td className="p-3 font-mono text-xs">{b.id}</td>
                <td className="p-3"><div className="font-semibold">{b.customerName}</div><div className="text-muted">{b.customerPhone}{b.customerLineId && ` · LINE ${b.customerLineId}`}</div></td>
                <td className="p-3">{b.eventType}<div className="max-w-xs text-muted">{b.details}</div></td>
                <td className="p-3 whitespace-nowrap">{b.eventDate}</td>
                <td className="p-3">{baht(b.totalPrice)}</td>
                <td className="p-3"><div className="flex flex-wrap gap-1">{STATUSES.map((s) => (
                  <form key={s} action={setBookingStatus.bind(null, b.id, s)}><button className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.status === s ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>{s}</button></form>
                ))}</div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-muted">ยังไม่มีรายการจอง</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
