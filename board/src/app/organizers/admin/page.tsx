import { notFound } from 'next/navigation';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { organizers, users } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { reviewOrganizer, toggleFeatured } from '../../organizer-actions';
export const metadata = { title: 'อนุมัติออแกไนซ์', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function OrganizerAdmin() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const rows = await db.select({ o: organizers, owner: users.displayName,
    pics: sql<number>`(select count(*)::int from board.images i where i.organizer_id = ${organizers.id})` })
    .from(organizers).innerJoin(users, eq(users.id, organizers.ownerId))
    .orderBy(sql`(${organizers.status} = 'pending') desc`, desc(organizers.updatedAt));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">อนุมัติออแกไนซ์</h1>
      {rows.map(({ o, owner, pics }) => (
        <article key={o.id} className="card space-y-2 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{o.name}</h2>
            <span className="rounded-full bg-surface2 px-2.5 py-0.5 text-xs font-semibold">{o.status}</span>
            {o.featured && <span className="text-xs text-brand">★ แนะนำ</span>}
            <span className="ml-auto text-xs text-muted">โดย {owner} · แก้ไข {timeAgo(o.updatedAt)} · {pics} รูป</span>
          </div>
          <p className="text-sm text-muted">{o.province} · {o.eventTypes.join(', ')} · {o.priceMin ?? '–'}–{o.priceMax ?? '–'} บาท</p>
          {o.bio && <p className="whitespace-pre-line text-sm">{o.bio}</p>}
          <p className="break-all text-xs text-muted">{[o.lineUrl, o.facebookUrl, o.instagramUrl, o.phone].filter(Boolean).join(' · ')}</p>
          <form action={reviewOrganizer} className="flex flex-wrap items-center gap-2 pt-2">
            <input type="hidden" name="id" value={o.id} />
            <input name="reason" placeholder="เหตุผล (กรณีไม่อนุมัติ)" className="input !w-auto min-w-0 flex-1 !py-2" />
            <button name="decision" value="approved" className="btn btn-primary !py-2 text-sm">อนุมัติ</button>
            <button name="decision" value="rejected" className="btn btn-ghost !py-2 text-sm text-red-500">ไม่อนุมัติ</button>
          </form>
          <form action={toggleFeatured.bind(null, o.id)}><button className="text-xs text-muted underline">{o.featured ? 'เลิกแนะนำ' : 'ตั้งเป็นแนะนำ'}</button></form>
        </article>
      ))}
      {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีโปรไฟล์ออแกไนซ์</p>}
    </div>
  );
}
