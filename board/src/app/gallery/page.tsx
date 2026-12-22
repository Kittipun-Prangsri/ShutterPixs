import Link from 'next/link';
import type { Metadata } from 'next';
import { and, desc, eq, sql } from 'drizzle-orm';
import { Upload } from 'lucide-react';
import { db } from '@/db';
import { albums, users } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/images';
import { coversFor } from '@/lib/albumqueries';
import { AlbumCard } from '@/components/AlbumCard';
export const metadata: Metadata = { title: 'แกลเลอรี' };
export const dynamic = 'force-dynamic';
const PAGE = 24;
// An album is public when approved and it has at least one approved photo.
const publicAlbum = sql`(board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'approved'))`;

export default async function Gallery({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string; tab?: string }> }) {
  const sp = await searchParams;
  const me = await currentUser();
  const cat = CATEGORY_KEYS.includes(sp.cat ?? '') ? sp.cat! : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  // Tabs: curated albums vs every approved album. Default to curated once any exists.
  const [{ n: featuredCount }] = await db.select({ n: sql<number>`count(*)::int` }).from(albums).where(and(publicAlbum, eq(albums.featured, true)));
  const tab = sp.tab === 'all' ? 'all' : sp.tab === 'featured' ? 'featured' : featuredCount > 0 ? 'featured' : 'all';
  const showFeatured = tab === 'featured';
  const [mine] = me ? await db.select({ n: sql<number>`count(*)::int` }).from(albums).where(and(eq(albums.userId, me.id), sql`(board.albums.status = 'pending' or exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'pending'))`)) : [{ n: 0 }];

  const rows = await db.select({ a: albums, name: users.displayName, n: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id and i.status = 'approved')` })
    .from(albums).innerJoin(users, eq(users.id, albums.userId))
    .where(and(publicAlbum, ...(cat ? [eq(albums.category, cat)] : []), ...(showFeatured ? [eq(albums.featured, true)] : [])))
    .orderBy(desc(albums.createdAt)).limit(PAGE + 1).offset((page - 1) * PAGE);
  const shown = rows.slice(0, PAGE);
  const covers = await coversFor(shown.map((r) => r.a.id), new Map(shown.map((r) => [r.a.id, r.a.coverImageId])));

  const href = (o: { cat?: string; tab?: string; page?: number }) => {
    const p = new URLSearchParams(); const c = 'cat' in o ? o.cat : cat; if (c) p.set('cat', c); p.set('tab', o.tab ?? tab);
    if (o.page && o.page > 1) p.set('page', String(o.page)); return `/gallery?${p}`;
  };
  const chip = (on: boolean) => `rounded-full px-3.5 py-1.5 font-semibold ${on ? 'bg-brand text-on-brand' : 'bg-surface2 text-muted hover:text-ink'}`;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-3xl font-extrabold">แกลเลอรี</h1><p className="text-muted">{showFeatured ? 'อัลบั้มคัดสรรโดยทีมงาน' : 'อัลบั้มจากสมาชิกในชุมชน (ผ่านการอนุมัติแล้ว)'}</p></div>
        <div className="ml-auto flex flex-wrap gap-2"><Link href="/gallery/import" className="btn btn-ghost">นำเข้าจาก Google Photos</Link><Link href="/gallery/upload" className="btn btn-primary"><Upload className="size-4" />สร้างอัลบั้ม / อัปโหลด</Link></div>
      </header>
      {mine.n > 0 && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">คุณมีอัลบั้มที่รออนุมัติ {mine.n} อัลบั้ม — <Link href="/gallery/mine" className="font-semibold text-brand underline">ดูอัลบั้มของฉัน</Link></p>}
      <div className="flex flex-wrap gap-2 text-sm" role="tablist" aria-label="ประเภทแกลเลอรี">
        <Link role="tab" aria-selected={showFeatured} href={href({ tab: 'featured', page: 1 })} className={chip(showFeatured)}>★ ผลงานคัดสรร</Link>
        <Link role="tab" aria-selected={!showFeatured} href={href({ tab: 'all', page: 1 })} className={chip(!showFeatured)}>อัลบั้มจากชุมชน</Link>
      </div>
      <nav aria-label="หมวดภาพ" className="flex flex-wrap gap-2 text-sm">
        <Link href={href({ cat: undefined, page: 1 })} className={chip(!cat)}>ทั้งหมด</Link>
        {CATEGORIES.map(([k, label]) => <Link key={k} href={href({ cat: k, page: 1 })} className={chip(cat === k)}>{label}</Link>)}
      </nav>
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {shown.map(({ a, name, n }) => <li key={a.id}><AlbumCard id={a.id} title={a.title} owner={name} category={a.category} count={n} cover={covers.get(a.id)} featured={a.featured} /></li>)}
        </ul>
      ) : <p className="card p-10 text-center text-muted">{showFeatured ? 'ยังไม่มีอัลบั้มคัดสรรในหมวดนี้' : 'ยังไม่มีอัลบั้มในหมวดนี้ — สร้างอัลบั้มแรกเลย!'}</p>}
      <nav className="flex justify-between">
        {page > 1 ? <Link className="btn btn-ghost" href={href({ page: page - 1 })}>← ก่อนหน้า</Link> : <span />}
        {rows.length > PAGE && <Link className="btn btn-ghost" href={href({ page: page + 1 })}>ถัดไป →</Link>}
      </nav>
    </div>
  );
}
