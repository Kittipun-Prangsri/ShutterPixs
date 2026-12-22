import { notFound } from 'next/navigation';
import Link from 'next/link';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, organizers, imageReports, albums } from '@/db/schema';
import { currentUser } from '@/lib/auth';
export const metadata = { title: 'แอดมิน', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Admin() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const [[b], [o], [r], [g]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(eq(bookings.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(organizers).where(eq(organizers.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(imageReports).where(eq(imageReports.status, 'open')),
    db.select({ n: sql<number>`count(*)::int` }).from(albums).where(sql`(board.albums.status = 'pending' or (board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'pending')))`),
  ]);
  const items = [
    { href: '/booking/admin', title: 'คิวจอง', desc: 'รอยืนยัน · ปิดรับวัน', n: b.n },
    { href: '/organizers/admin', title: 'อนุมัติออแกไนซ์', desc: 'โปรไฟล์รอตรวจสอบ', n: o.n },
    { href: '/gallery/review', title: 'ตรวจอัลบั้มแกลเลอรี', desc: 'อัลบั้มรออนุมัติ · ซ่อน', n: g.n },
    { href: '/admin/reports', title: 'รายงานรูปภาพ', desc: 'คำขอแจ้งลบรูป', n: r.n },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">แอดมิน</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <Link key={i.href} href={i.href} className="card p-6 transition hover:-translate-y-1 hover:border-brand">
            <div className="flex items-center"><h2 className="font-bold">{i.title}</h2>
              {i.n > 0 && <span className="ml-auto rounded-full bg-brand2 px-2.5 py-0.5 text-xs font-bold text-white">{i.n}</span>}</div>
            <p className="mt-1 text-sm text-muted">{i.desc}</p>
            <p className="mt-4 text-3xl font-extrabold text-brand">{i.n}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
