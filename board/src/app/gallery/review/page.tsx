import Link from 'next/link';
import { notFound } from 'next/navigation';
import { desc, eq, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { albums, images, users } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { imgSrc } from '@/lib/imgsrc';
import { timeAgo } from '@/lib/format';
import { CATEGORIES } from '@/lib/images';
import { reviewAlbum } from '../../actions';
export const metadata = { title: 'ตรวจอัลบั้มแกลเลอรี', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Review() {
  const me = await currentUser(); if (me?.role !== 'admin') notFound();
  const needs = sql`(board.albums.status = 'pending' or (board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'pending')))`;
  const rows = await db.select({ a: albums, u: users.displayName,
    total: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id)`,
    pend: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id and i.status = 'pending')` })
    .from(albums).innerJoin(users, eq(users.id, albums.userId)).where(or(needs, eq(albums.status, 'hidden'))).orderBy(desc(albums.createdAt)).limit(100);
  const ids = rows.map((r) => r.a.id);
  const previews = ids.length ? await db.select().from(images).where(sql`${images.albumId} in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)}) and ${images.status} <> 'hidden'`).orderBy(images.id) : [];
  const prev = (id: number) => previews.filter((p) => p.albumId === id).slice(0, 4);
  const queue = rows.filter((r) => r.a.status !== 'hidden'); const hidden = rows.filter((r) => r.a.status === 'hidden');
  const Card = ({ r }: { r: (typeof rows)[number] }) => (
    <li className="card space-y-3 p-4">
      <div className="flex flex-wrap items-baseline gap-x-3"><Link href={`/gallery/album/${r.a.id}`} className="text-lg font-bold hover:text-brand">{r.a.title}</Link>
        <span className="text-sm text-muted">{r.u} · {CATEGORIES.find((c) => c[0] === r.a.category)?.[1]} · {timeAgo(r.a.createdAt)}{r.a.albumUrl ? ' · Google Photos' : ''}</span></div>
      <p className="text-sm">{r.a.status === 'pending' ? `อัลบั้มใหม่ · ${r.total} รูป` : r.a.status === 'approved' ? `อัลบั้มที่แสดงอยู่ · รูปใหม่รออนุมัติ ${r.pend} จาก ${r.total} รูป` : `${r.total} รูป`}</p>
      <ul className="grid grid-cols-4 gap-2">{prev(r.a.id).map((p) => <li key={p.id}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={imgSrc(p, 'thumb')} referrerPolicy="no-referrer" alt="" loading="lazy" className="aspect-[4/5] w-full rounded-lg object-cover" /></li>)}</ul>
      <div className="flex gap-2">
        <form action={reviewAlbum.bind(null, r.a.id, 'approved')}><button className="btn btn-primary !py-1.5 text-sm">อนุมัติ{r.a.status === 'approved' ? 'รูปใหม่' : 'อัลบั้ม'}</button></form>
        {r.a.status !== 'hidden' && <form action={reviewAlbum.bind(null, r.a.id, 'hidden')}><button className="btn btn-ghost !py-1.5 text-sm text-red-500">ซ่อนอัลบั้ม</button></form>}
      </div>
    </li>
  );
  return (
    <div className="space-y-8">
      <header><h1 className="text-3xl font-extrabold">ตรวจอัลบั้มแกลเลอรี</h1><p className="text-muted">อนุมัติทั้งอัลบั้มทีเดียว · <Link href="/admin" className="underline">กลับหน้าแอดมิน</Link></p></header>
      <section className="space-y-3"><h2 className="text-xl font-bold">รออนุมัติ ({queue.length})</h2>
        {queue.length ? <ul className="grid gap-4 lg:grid-cols-2">{queue.map((r) => <Card key={r.a.id} r={r} />)}</ul> : <p className="card p-8 text-center text-muted">ไม่มีอัลบั้มรออนุมัติ 🎉</p>}</section>
      {hidden.length > 0 && <section className="space-y-3"><h2 className="text-xl font-bold">ที่ซ่อนไว้ ({hidden.length})</h2><ul className="grid gap-4 lg:grid-cols-2">{hidden.map((r) => <Card key={r.a.id} r={r} />)}</ul></section>}
    </div>
  );
}
