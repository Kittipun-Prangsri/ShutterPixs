import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { and, desc, eq, gt, lt, asc, sql } from 'drizzle-orm';
import { imagePublic } from '@/lib/organizers';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { db } from '@/db';
import { images, users, albums } from '@/db/schema';
import { currentUser, isMod } from '@/lib/auth';
import { CATEGORIES } from '@/lib/images';
import { imgSrc } from '@/lib/imgsrc';
import { timeAgo } from '@/lib/format';
import { Avatar } from '@/components/Avatar';
import { deleteImage, toggleHeroPin, reviewImage, setAlbumCover } from '../../actions';
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = Number((await params).id);
  const [i] = Number.isInteger(id) ? await db.select().from(images).where(eq(images.id, id)).limit(1) : [];
  return { title: i?.caption || 'รูปภาพ', openGraph: i ? { images: [imgSrc(i, 'thumb')] } : undefined };
}

export default async function ImagePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [row] = await db.select({ i: images, u: users }).from(images).innerJoin(users, eq(users.id, images.userId)).where(eq(images.id, id)).limit(1);
  if (!row) notFound();
  const me0 = await currentUser();
  // Organizer images stay hidden until the organizer is approved (owner and admin can still preview).
  const [vis] = await db.select({ ok: sql<boolean>`(${imagePublic})` }).from(images).where(eq(images.id, id)).limit(1);
  if (!vis?.ok && !(me0 && (me0.id === row.i.userId || me0.role === 'admin'))) notFound();
  const { i, u } = row;
  const me = await currentUser();
  const [[newer], [older]] = await Promise.all([
    db.select({ id: images.id }).from(images).where(and(gt(images.id, id), imagePublic, ...(i.albumId ? [eq(images.albumId, i.albumId)] : []))).orderBy(asc(images.id)).limit(1),
    db.select({ id: images.id }).from(images).where(and(lt(images.id, id), imagePublic, ...(i.albumId ? [eq(images.albumId, i.albumId)] : []))).orderBy(desc(images.id)).limit(1),
  ]);
  const [album] = i.albumId ? await db.select().from(albums).where(eq(albums.id, i.albumId)).limit(1) : [];
  const catLabel = CATEGORIES.find((c) => c[0] === i.category)?.[1];
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <nav className="text-sm text-muted"><Link href="/gallery" className="hover:text-ink">แกลเลอรี</Link> / {album ? <Link href={`/gallery/album/${album.id}`} className="hover:text-ink">{album.title}</Link> : <Link href={`/gallery?tab=all&cat=${i.category}`} className="hover:text-ink">{catLabel}</Link>}</nav>
      <figure className="card relative overflow-hidden bg-black/5 p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgSrc(i, 'full')} referrerPolicy="no-referrer" alt={i.caption || `ภาพโดย ${u.displayName}`} width={i.width} height={i.height} className="mx-auto max-h-[80vh] w-auto rounded-xl object-contain" />
        {older && <Link aria-label="รูปก่อนหน้า" href={`/gallery/${older.id}`} className="btn btn-ghost absolute left-4 top-1/2 !p-2.5"><ChevronLeft className="size-5" /></Link>}
        {newer && <Link aria-label="รูปถัดไป" href={`/gallery/${newer.id}`} className="btn btn-ghost absolute right-4 top-1/2 !p-2.5"><ChevronRight className="size-5" /></Link>}
      </figure>
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <Avatar name={u.displayName} username={u.username} />
        <div className="text-sm"><Link href={`/u/${u.username}`} className="font-semibold hover:text-brand">{u.displayName}</Link><div className="text-muted">{timeAgo(i.createdAt)} · {i.width}×{i.height}</div></div>
        {i.caption && <p className="basis-full text-sm sm:ml-4 sm:basis-auto">{i.caption}</p>}
        {i.albumUrl && <a href={i.albumUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-muted underline hover:text-ink">ดูอัลบั้มต้นฉบับใน Google Photos</a>}
        <Link href={`/gallery/${id}/report`} className="text-xs text-muted underline hover:text-ink">แจ้งลบรูปนี้</Link>
        {i.status !== 'approved' && <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-600">{i.status === 'pending' ? 'รออนุมัติ (เห็นเฉพาะเจ้าของและแอดมิน)' : 'ถูกซ่อน'}</span>}
        {me?.role === 'admin' && <div className="flex flex-wrap gap-2">
          {i.status !== 'approved' && <form action={reviewImage.bind(null, id, 'approved')}><button className="btn btn-primary !py-1.5 text-sm">อนุมัติ</button></form>}
          {i.status !== 'hidden' && <form action={reviewImage.bind(null, id, 'hidden')}><button className="btn btn-ghost !py-1.5 text-sm text-red-500">ซ่อนรูป</button></form>}</div>}
        {me?.role === 'admin' && <form action={toggleHeroPin.bind(null, id)}><button className="btn btn-ghost !py-1.5 text-sm">{i.heroPinned ? '★ เลิกใช้เป็นรูปปก' : '☆ ตั้งเป็นรูปปกหน้าแรก'}</button></form>}
        {me && album && (me.id === i.userId || me.role === 'admin') && <form action={setAlbumCover.bind(null, album.id, id)}><button className="btn btn-ghost !py-1.5 text-sm">ใช้เป็นปกอัลบั้ม</button></form>}
        {me && (me.id === i.userId || isMod(me)) && <form action={deleteImage.bind(null, id)} className="ml-auto"><button className="btn btn-ghost !py-2 text-sm text-red-500"><Trash2 className="size-4" />ลบรูป</button></form>}
      </div>
    </div>
  );
}
