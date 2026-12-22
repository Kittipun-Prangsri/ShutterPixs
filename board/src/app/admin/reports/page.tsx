import { notFound } from 'next/navigation';
import Link from 'next/link';
import { desc, sql } from 'drizzle-orm';
import { db } from '@/db';
import { imageReports } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { resolveReport } from '../../report-actions';
import { REPORT_REASONS } from '@/lib/reports';
export const metadata = { title: 'รายงานรูปภาพ', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Reports() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const rows = await db.select().from(imageReports).orderBy(sql`(${imageReports.status} = 'open') desc`, desc(imageReports.createdAt)).limit(100);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">รายงานรูปภาพ</h1>
      {rows.map((r) => (
        <article key={r.id} className="card flex flex-wrap gap-4 p-4">
          {r.imageId ? (
            <Link href={`/gallery/${r.imageId}`} target="_blank">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/media/${r.imageThumbKey}`} alt="รูปที่ถูกแจ้ง" className="size-28 rounded-xl object-cover" /></Link>
          ) : <div className="grid size-28 place-items-center rounded-xl bg-surface2 text-xs text-muted">รูปถูกลบแล้ว</div>}
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <div className="flex flex-wrap items-center gap-2"><span className="font-bold">{REPORT_REASONS[r.reason as keyof typeof REPORT_REASONS] ?? r.reason}</span>
              <span className="rounded-full bg-surface2 px-2.5 py-0.5 text-xs font-semibold">{r.status}</span><span className="text-muted">{timeAgo(r.createdAt)}</span></div>
            {r.detail && <p className="whitespace-pre-line">{r.detail}</p>}
            {r.contact && <p className="text-muted">ติดต่อกลับ: {r.contact}</p>}
            {r.status === 'open' && (
              <form action={resolveReport} className="flex flex-wrap gap-2 pt-2">
                <input type="hidden" name="id" value={r.id} />
                {r.imageId && <button name="decision" value="removed" className="btn btn-primary !py-2 text-sm">ลบรูปนี้</button>}
                <button name="decision" value="dismissed" className="btn btn-ghost !py-2 text-sm">ไม่ดำเนินการ</button>
              </form>
            )}
          </div>
        </article>
      ))}
      {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีรายงาน</p>}
    </div>
  );
}
