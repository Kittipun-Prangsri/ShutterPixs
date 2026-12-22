import { notFound } from 'next/navigation';
import Link from 'next/link';
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { baht } from '@/lib/format';
import { setBookingStatus, setBookingPaid, blockDate, unblockDate } from '../../actions';
import { bookingBlocks } from '@/db/schema';
import { asc, gte } from 'drizzle-orm';
import { todayTH } from '@/lib/dates';
import { cleanQ } from '@/lib/cleanq';
import { Form, Field } from '@/components/Form';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการคิวจอง', robots: { index: false } };
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const TABS = [['all', 'ทั้งหมด'], ['pending', 'รอยืนยัน'], ['upcoming', 'งานที่กำลังจะถึง']] as const;

export default async function BookingAdmin({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound(); // hide the page's existence from everyone else
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.s) ? (sp.s as 'all' | 'pending' | 'upcoming') : 'all';
  const q = cleanQ(sp.q, 60);
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const conds: SQL[] = [];
  if (tab === 'pending') conds.push(eq(bookings.status, 'pending'));
  if (tab === 'upcoming') conds.push(inArray(bookings.status, ['pending', 'confirmed']), gte(bookings.eventDate, todayTH()));
  if (q) conds.push(or(ilike(bookings.id, like), ilike(bookings.customerName, like), ilike(bookings.customerPhone, like))!);
  const rows = await db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(tab === 'upcoming' ? asc(bookings.eventDate) : desc(bookings.createdAt)).limit(200);
  const counts = Object.fromEntries((await db.select({ s: bookings.status, n: sql<number>`count(*)::int` }).from(bookings).groupBy(bookings.status)).map((r) => [r.s, r.n])) as Record<string, number>;
  const blocks = await db.select().from(bookingBlocks).where(gte(bookingBlocks.date, todayTH())).orderBy(asc(bookingBlocks.date));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">จัดการคิวจอง</h1>
        <a href={`/booking/admin/export?year=${todayTH().slice(0, 4)}`} className="btn btn-ghost !py-2 text-sm">ดาวน์โหลด CSV ปี {todayTH().slice(0, 4)}</a></div>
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
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/booking/admin?s=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${tab === k ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>
            {label}{k === 'pending' && counts.pending ? ` (${counts.pending})` : ''}</Link>
        ))}
        <form className="ml-auto flex gap-2"><input type="hidden" name="s" value={tab} />
          <input name="q" defaultValue={q} placeholder="ค้นหารหัส / ชื่อ / เบอร์" maxLength={60} className="input !py-1.5 text-sm" />
          <button className="btn btn-ghost !py-1.5 text-sm">ค้นหา</button></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{['รหัส', 'ลูกค้า', 'งาน', 'วันที่', 'ราคา / ชำระแล้ว', 'สถานะ'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ b, pkg }) => (
              <tr key={b.id} id={b.id} className="scroll-mt-24 border-t border-line align-top target:bg-brand/10">
                <td className="p-3 font-mono text-xs">{b.id}</td>
                <td className="p-3"><div className="font-semibold">{b.customerName}</div><div className="text-muted">{b.customerPhone}{b.customerLineId && ` · LINE ${b.customerLineId}`}</div></td>
                <td className="p-3">{pkg}<div className="max-w-xs text-muted">{b.details}</div></td>
                <td className="p-3 whitespace-nowrap">{b.eventDate}</td>
                <td className="p-3 whitespace-nowrap"><div>{baht(b.totalPrice)}</div>
                  <div className={`text-xs ${b.paidAmount >= b.totalPrice ? 'text-emerald-600' : 'text-muted'}`}>{b.paidAmount >= b.totalPrice ? 'ชำระครบ' : `ชำระแล้ว ${baht(b.paidAmount)}`}</div>
                  <Form action={setBookingPaid} submit="บันทึก" className="mt-1 flex items-center gap-1">
                    <input type="hidden" name="id" value={b.id} />
                    <input name="paid" type="number" min={0} max={b.totalPrice} step={1} defaultValue={b.paidAmount} aria-label="ยอดที่รับแล้ว" className="input !w-24 !py-1 text-xs" />
                  </Form></td>
                <td className="p-3"><div className="flex flex-wrap gap-1">{STATUSES.map((s) => (
                  <form key={s} action={setBookingStatus.bind(null, b.id, s)}><button className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.status === s ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>{STATUS_TH[s]}</button></form>
                ))}</div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-muted">{q || tab !== 'all' ? 'ไม่พบรายการที่ตรงกับตัวกรอง' : 'ยังไม่มีรายการจอง'}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
