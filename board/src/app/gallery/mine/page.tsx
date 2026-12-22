import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq, sql } from 'drizzle-orm';
import { Plus } from 'lucide-react';
import { db } from '@/db';
import { albums } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { coversFor } from '@/lib/albumqueries';
import { AlbumCard } from '@/components/AlbumCard';
export const metadata = { title: 'อัลบั้มของฉัน', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Mine({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const me = await currentUser(); if (!me) redirect('/login?next=/gallery/mine');
  const sent = (await searchParams).sent;
  const rows = await db.select({ a: albums,
    total: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id)`,
    pend: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id and i.status = 'pending')` })
    .from(albums).where(eq(albums.userId, me.id)).orderBy(desc(albums.createdAt)).limit(200);
  const covers = await coversFor(rows.map((r) => r.a.id), new Map(rows.map((r) => [r.a.id, r.a.coverImageId])), true);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3"><div><h1 className="text-3xl font-extrabold">อัลบั้มของฉัน</h1><p className="text-muted">อัลบั้มและรูปใหม่จะแสดงในแกลเลอรีหลังทีมงานตรวจสอบและอนุมัติ คุณจะได้รับแจ้งเตือนเมื่อมีผล</p></div>
        <Link href="/gallery/upload" className="btn btn-primary ml-auto"><Plus className="size-4" />สร้างอัลบั้มใหม่</Link></header>
      {sent && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600">ส่งเรียบร้อย รออนุมัติจากทีมงาน</p>}
      {rows.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {rows.map(({ a, total, pend }) => <li key={a.id}><AlbumCard id={a.id} title={a.title} owner={a.status === 'approved' ? 'แสดงแล้ว' : a.status === 'hidden' ? 'ถูกซ่อน' : 'รออนุมัติ'} category={a.category} count={total} cover={covers.get(a.id)} featured={a.featured}
            badge={a.status === 'pending' ? 'รออนุมัติ' : a.status === 'hidden' ? 'ถูกซ่อน' : pend > 0 ? `รูปใหม่ ${pend} รออนุมัติ` : undefined} /></li>)}
        </ul>
      ) : <p className="card p-10 text-center text-muted">ยังไม่มีอัลบั้ม <Link href="/gallery/upload" className="text-brand underline">สร้างอัลบั้มแรก</Link></p>}
    </div>
  );
}
