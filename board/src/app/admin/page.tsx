import { notFound } from 'next/navigation';
import Link from 'next/link';
import { and, asc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '@/db';
import { payments, bookings, packages, organizers, imageReports, albums, reviews } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { daysInMonth, monthLabel, todayTH } from '@/lib/dates';
import { baht } from '@/lib/format';
export const metadata = { title: 'แอดมิน', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Admin() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const [[b], [o], [r], [rv], [g], [pk], [sl]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(eq(bookings.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(organizers).where(eq(organizers.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(imageReports).where(eq(imageReports.status, 'open')),
    db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(albums).where(sql`(board.albums.status = 'pending' or (board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'pending')))`),
    db.select({ n: sql<number>`count(*)::int` }).from(packages).where(eq(packages.active, true)),
    db.select({ n: sql<number>`count(distinct ${payments.bookingId})::int` }).from(payments).where(eq(payments.status, 'pending')),
  ]);
  const today = todayTH(), ym = today.slice(0, 7);
  const [[m], upcoming] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${bookings.totalPrice}), 0)::int`, paid: sql<number>`coalesce(sum(${bookings.paidAmount}), 0)::int` }).from(bookings)
      .where(and(gte(bookings.eventDate, `${ym}-01`), lte(bookings.eventDate, `${ym}-${String(daysInMonth(ym)).padStart(2, '0')}`), inArray(bookings.status, ['confirmed', 'completed']), eq(bookings.isTest, false))),
    db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId))
      .where(and(gte(bookings.eventDate, today), inArray(bookings.status, ['pending', 'confirmed']))).orderBy(asc(bookings.eventDate)).limit(5),
  ]);
  const items = [
    { href: '/booking/admin', title: 'คิวจอง', desc: 'รอยืนยัน · ปิดรับวัน', n: b.n },
    { href: '/organizers/admin', title: 'อนุมัติออแกไนซ์', desc: 'โปรไฟล์รอตรวจสอบ', n: o.n },
    { href: '/gallery/review', title: 'ตรวจอัลบั้มแกลเลอรี', desc: 'อัลบั้มรออนุมัติ · ซ่อน', n: g.n },
    { href: '/admin/reports', title: 'รายงานรูปภาพ', desc: 'คำขอแจ้งลบรูป', n: r.n },
    { href: '/admin/reviews', title: 'ตรวจรีวิว', desc: 'รีวิวรออนุมัติ', n: rv.n },
    { href: '/booking/admin?s=slips', title: 'ตรวจสลิปโอน', desc: 'สลิปรอยืนยัน', n: sl.n },
    { href: '/admin/payment', title: 'วิธีชำระเงิน', desc: 'บัญชี · พร้อมเพย์ · % มัดจำ', n: 0 },
    { href: '/admin/pricing', title: 'แก้ไขราคา', desc: 'แพ็กเกจที่เปิดขาย · ค่าเดินทาง · บริการเสริม', n: pk.n },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">แอดมิน</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <Link key={i.href} href={i.href} className="card p-6 transition hover:-translate-y-1 hover:border-brand">
            <div className="flex items-center"><h2 className="font-bold">{i.title}</h2>
              {i.n > 0 && <span className="ml-auto rounded-full bg-brand2 px-2.5 py-0.5 text-xs font-bold text-on-brand">{i.n}</span>}</div>
            <p className="mt-1 text-sm text-muted">{i.desc}</p>
            <p className="mt-4 text-3xl font-extrabold text-brand">{i.n}</p>
          </Link>
        ))}
      </div>
      <section className="card p-5">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <h2 className="font-bold">ภาพรวม {monthLabel(ym)}</h2>
          <p className="text-sm text-muted">งานที่ยืนยันแล้ว/เสร็จสิ้น <b className="text-ink">{m.n}</b> งาน · มูลค่ารวม <b className="text-ink">{baht(m.sum)}</b> · รับแล้ว <b className="text-ok">{baht(m.paid)}</b> · ค้างรับ <b className="text-ink">{baht(m.sum - m.paid)}</b></p>
        </div>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-muted">งานที่กำลังจะถึง</h3>
        <ul className="divide-y divide-line text-sm">
          {upcoming.map(({ b, pkg }) => (
            <li key={b.id}><Link href={`/booking/admin?s=upcoming#${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 hover:text-brand">
              <span className="font-semibold">{b.eventDate}</span><span>{pkg}</span><span className="text-muted">{b.customerName}</span>
              <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.status === 'confirmed' ? 'bg-emerald-500/15 text-ok' : 'bg-amber-500/15 text-warn'}`}>{b.status === 'confirmed' ? 'ยืนยันแล้ว' : 'รอยืนยัน'}</span>
            </Link></li>
          ))}
        </ul>
        {!upcoming.length && <p className="py-4 text-center text-sm text-muted">ยังไม่มีงานที่กำลังจะถึง</p>}
      </section>
    </div>
  );
}
