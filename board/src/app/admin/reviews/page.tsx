import { notFound } from 'next/navigation';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages, reviews, users } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Stars } from '@/components/Stars';
import { moderateReview } from '../../review-actions';
export const metadata = { title: 'ตรวจรีวิว', robots: { index: false } };
export const dynamic = 'force-dynamic';

const TH = { pending: 'รออนุมัติ', approved: 'แสดงอยู่', hidden: 'ซ่อน' } as const;

export default async function AdminReviews() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const rows = await db.select({ r: reviews, name: users.displayName, pkg: packages.name, date: bookings.eventDate })
    .from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(bookings, eq(bookings.id, reviews.bookingId)).innerJoin(packages, eq(packages.id, bookings.packageId))
    .orderBy(sql`(${reviews.status} = 'pending') desc`, desc(reviews.createdAt)).limit(100);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">ตรวจรีวิว</h1>
      {rows.map(({ r, name, pkg, date }) => (
        <article key={r.id} className="card space-y-2 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <Stars n={r.rating} /><b>{name}</b><span className="text-muted">{pkg} · งานวันที่ {date} · {timeAgo(r.createdAt)}</span>
            <span className="ml-auto rounded-full bg-surface2 px-2.5 py-0.5 text-xs font-semibold">{TH[r.status as keyof typeof TH] ?? r.status}</span>
          </div>
          <p className="whitespace-pre-line">{r.comment}</p>
          <form action={moderateReview} className="flex gap-2 pt-1"><input type="hidden" name="id" value={r.id} />
            {r.status !== 'approved' && <button name="decision" value="approved" className="btn btn-primary !py-2 text-sm">อนุมัติ</button>}
            {r.status !== 'hidden' && <button name="decision" value="hidden" className="btn btn-ghost !py-2 text-sm">ซ่อน</button>}
          </form>
        </article>
      ))}
      {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีรีวิว</p>}
    </div>
  );
}
