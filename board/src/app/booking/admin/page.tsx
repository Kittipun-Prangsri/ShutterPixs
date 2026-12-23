import { notFound } from 'next/navigation';
import Link from 'next/link';
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages, payments } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { baht } from '@/lib/format';
import { setBookingStatus, setBookingPaid, blockDate, unblockDate } from '../../actions';
import { bookingBlocks } from '@/db/schema';
import { asc, gte } from 'drizzle-orm';
import { todayTH } from '@/lib/dates';
import { cleanQ } from '@/lib/cleanq';
import { Form, Field } from '@/components/Form';
import { decidePayment, setDepositAmount, updateEventInfo, setBookingTest, deleteBooking, deleteTestBookings } from '../../payment-actions';
import { ConfirmForm } from '@/components/ConfirmButton';
import { getPaymentConfig, depositFor } from '@/lib/site-settings';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการคิวจอง', robots: { index: false } };
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const TABS = [['all', 'ทั้งหมด'], ['pending', 'รอยืนยัน'], ['slips', 'รอตรวจสลิป'], ['upcoming', 'งานที่กำลังจะถึง']] as const;
const PAY_TH = { pending: 'รอตรวจ', confirmed: 'ยืนยันแล้ว', rejected: 'ไม่ผ่าน' } as const;

export default async function BookingAdmin({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound(); // hide the page's existence from everyone else
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.s) ? (sp.s as 'all' | 'pending' | 'slips' | 'upcoming') : 'all';
  const q = cleanQ(sp.q, 60);
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const conds: SQL[] = [];
  if (tab === 'pending') conds.push(eq(bookings.status, 'pending'));
  if (tab === 'slips') conds.push(sql`exists (select 1 from board.payments p where p.booking_id = ${bookings.id} and p.status = 'pending')`);
  if (tab === 'upcoming') conds.push(inArray(bookings.status, ['pending', 'confirmed']), gte(bookings.eventDate, todayTH()));
  if (q) conds.push(or(ilike(bookings.id, like), ilike(bookings.customerName, like), ilike(bookings.customerPhone, like))!);
  const rows = await db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(tab === 'upcoming' ? asc(bookings.eventDate) : desc(bookings.createdAt)).limit(200);
  const [pays, cfg] = await Promise.all([rows.length ? db.select().from(payments).where(inArray(payments.bookingId, rows.map((r) => r.b.id))).orderBy(asc(payments.createdAt)) : Promise.resolve([]), getPaymentConfig()]);
  const [{ n: slipN }] = await db.select({ n: sql<number>`count(distinct ${payments.bookingId})::int` }).from(payments).where(eq(payments.status, 'pending'));
  const counts = Object.fromEntries((await db.select({ s: bookings.status, n: sql<number>`count(*)::int` }).from(bookings).groupBy(bookings.status)).map((r) => [r.s, r.n])) as Record<string, number>;
  const [{ n: testN }] = await db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(eq(bookings.isTest, true));
  const blocks = await db.select().from(bookingBlocks).where(gte(bookingBlocks.date, todayTH())).orderBy(asc(bookingBlocks.date));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">จัดการคิวจอง</h1>
        <div className="flex flex-wrap items-center gap-2">
          {testN > 0 && <ConfirmForm action={deleteTestBookings} message={`ลบรายการที่ทำเครื่องหมายทดสอบทั้งหมด ${testN} รายการ ถาวร? จะลบประวัติแจ้งโอนและสลิปด้วย ย้อนกลับไม่ได้`} className="btn btn-ghost !py-2 text-sm text-bad">ล้างรายการทดสอบ ({testN})</ConfirmForm>}
          <a href={`/booking/admin/export?year=${todayTH().slice(0, 4)}`} className="btn btn-ghost !py-2 text-sm">ดาวน์โหลด CSV ปี {todayTH().slice(0, 4)}</a></div></div>
      <section className="card p-5">
        <h2 className="mb-3 font-bold">ปิดรับวัน (วันหยุด / ติดงานอื่น)</h2>
        <Form action={blockDate} submit="ปิดรับวันนี้" className="flex flex-wrap items-end gap-3">
          <Field label="วันที่"><input name="date" type="date" required min={todayTH()} className="input" /></Field>
          <Field label="เหตุผล (ไม่บังคับ)"><input name="reason" maxLength={100} className="input" /></Field>
        </Form>
        {blocks.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{blocks.map((b) => (
          <li key={b.date}><form action={unblockDate.bind(null, b.date)}><button title="กดเพื่อเปิดรับอีกครั้ง" className="rounded-full bg-surface2 px-3 py-1 text-sm hover:text-bad">{b.date}{b.reason && ` · ${b.reason}`} ✕</button></form></li>
        ))}</ul>}
      </section>
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/booking/admin?s=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${tab === k ? 'bg-brand text-on-brand' : 'bg-surface2 text-muted hover:text-ink'}`}>
            {label}{k === 'pending' && counts.pending ? ` (${counts.pending})` : ''}{k === 'slips' && slipN ? ` (${slipN})` : ''}</Link>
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
                <td className="p-3 font-mono text-xs">{b.id}
                  {b.isTest && <div className="mt-1 inline-block rounded-full bg-warn/15 px-2 py-0.5 font-sans font-semibold text-warn">ทดสอบ</div>}
                  <div className="mt-2 flex flex-col items-start gap-1 font-sans">
                    <form action={setBookingTest}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="test" value={b.isTest ? '0' : '1'} />
                      <button className="text-muted underline hover:text-ink">{b.isTest ? 'เอาเครื่องหมายทดสอบออก' : 'ทำเครื่องหมายว่าทดสอบ'}</button></form>
                    {(b.isTest || b.status === 'cancelled') && <ConfirmForm action={deleteBooking} fields={{ id: b.id }} message={`ลบการจอง ${b.id} ถาวร? จะลบประวัติแจ้งโอนและสลิปด้วย ย้อนกลับไม่ได้`} className="text-bad underline">ลบการจองนี้</ConfirmForm>}
                  </div></td>
                <td className="p-3"><div className="font-semibold">{b.customerName}</div><div className="text-muted">{b.customerPhone}{b.customerLineId && ` · LINE ${b.customerLineId}`}</div></td>
                <td className="p-3">{pkg}<div className="max-w-xs text-muted">{b.details}</div>
                  <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold text-brand">ข้อมูลงาน / เอกสาร</summary>
                    <Form action={updateEventInfo} submit="บันทึกข้อมูลงาน" className="mt-2 space-y-1">
                      <input type="hidden" name="id" value={b.id} />
                      <input name="hostName" defaultValue={b.hostName} maxLength={120} placeholder="เจ้าภาพ / ผู้ว่าจ้าง" aria-label="เจ้าภาพ" className="input !py-1 text-xs" />
                      <input name="eventName" defaultValue={b.eventName} maxLength={160} placeholder="ชื่องาน" aria-label="ชื่องาน" className="input !py-1 text-xs" />
                      <input name="eventTime" defaultValue={b.eventTime} maxLength={120} placeholder="เวลา / กำหนดการ" aria-label="เวลา" className="input !py-1 text-xs" />
                      <input name="venue" defaultValue={b.venue} maxLength={200} placeholder="สถานที่" aria-label="สถานที่" className="input !py-1 text-xs" />
                    </Form>
                    <div className="mt-2 flex gap-3"><a href={`/booking/doc?id=${b.id}&type=booking`} target="_blank" rel="noopener" className="text-brand underline">ใบจอง</a>
                      <a href={`/booking/doc?id=${b.id}&type=quote`} target="_blank" rel="noopener" className="text-brand underline">ใบเสนอราคา</a></div></details></td>
                <td className="p-3 whitespace-nowrap">{b.eventDate}</td>
                <td className="p-3 whitespace-nowrap"><div>{baht(b.totalPrice)}</div>
                  <div className={`text-xs ${b.paidAmount >= b.totalPrice ? 'text-ok' : 'text-muted'}`}>{b.paidAmount >= b.totalPrice ? 'ชำระครบ' : `ชำระแล้ว ${baht(b.paidAmount)}`}</div>
                  <Form action={setBookingPaid} submit="บันทึก" className="mt-1 flex items-center gap-1">
                    <input type="hidden" name="id" value={b.id} />
                    <input name="paid" type="number" min={0} max={b.totalPrice} step={1} defaultValue={b.paidAmount} aria-label="ยอดที่รับแล้ว" className="input !w-24 !py-1 text-xs" />
                  </Form>
                  <form action={setDepositAmount} className="mt-2 flex items-center gap-1 text-xs text-muted"><input type="hidden" name="id" value={b.id} />มัดจำ
                    <input name="deposit" type="number" min={0} max={b.totalPrice} step={1} defaultValue={b.depositAmount ?? depositFor(b.totalPrice, cfg.depositPercent, cfg.depositFixed)} aria-label="ยอดมัดจำ" className="input !w-24 !py-1 text-xs" />
                    <button className="rounded-full bg-surface2 px-2 py-1 font-semibold hover:text-ink">ตั้ง</button></form>
                  {pays.filter((x) => x.bookingId === b.id).map((x) => (
                    <div key={x.id} className="mt-2 rounded-xl border border-line p-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-2"><b>{baht(x.amount)}</b><span className="text-muted">{x.kind === 'deposit' ? 'มัดจำ' : 'ส่วนที่เหลือ'} · {x.method === 'promptpay' ? 'พร้อมเพย์' : 'โอนบัญชี'}</span>
                        <span className={`font-semibold ${x.status === 'confirmed' ? 'text-ok' : x.status === 'rejected' ? 'text-bad' : 'text-warn'}`}>{PAY_TH[x.status as keyof typeof PAY_TH] ?? x.status}</span>
                        <a href={`/booking/slip/${x.id}`} target="_blank" rel="noopener" className="text-brand underline">ดูสลิป</a></div>
                      {x.status === 'pending' && (
                        <form action={decidePayment} className="mt-1 flex flex-wrap items-center gap-1"><input type="hidden" name="id" value={x.id} />
                          <input name="note" maxLength={200} placeholder="หมายเหตุ (ถ้าไม่ผ่าน)" aria-label="หมายเหตุ" className="input !w-40 !py-1 text-xs" />
                          <button name="decision" value="confirmed" className="rounded-full bg-brand px-2.5 py-1 font-semibold text-on-brand">ยืนยันยอด</button>
                          <button name="decision" value="rejected" className="rounded-full bg-surface2 px-2.5 py-1 font-semibold text-muted hover:text-bad">ไม่ผ่าน</button></form>)}
                    </div>))}</td>
                <td className="p-3"><div className="flex flex-wrap gap-1">{STATUSES.map((s) => (
                  <form key={s} action={setBookingStatus.bind(null, b.id, s)}><button className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.status === s ? 'bg-brand text-on-brand' : 'bg-surface2 text-muted hover:text-ink'}`}>{STATUS_TH[s]}</button></form>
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
