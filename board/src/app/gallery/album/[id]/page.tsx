import Link from 'next/link';
import { notFound } from 'next/navigation';
import { toId } from '@/lib/ids';
import type { Metadata } from 'next';
import { and, asc, eq } from 'drizzle-orm';
import { ExternalLink, Plus, Star, Trash2 } from 'lucide-react';
import { db } from '@/db';
import { albums, images, users } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/images';
import { imgSrc } from '@/lib/imgsrc';
import { coversFor } from '@/lib/albumqueries';
import { AlbumEdit } from '@/components/AlbumEdit';
import { deleteAlbum, reviewAlbum, toggleAlbumFeatured } from '../../../actions';
export const dynamic = 'force-dynamic';

const load = async (raw: string) => {
  const id = toId(raw); if (!id) return null;
  const [row] = await db.select({ a: albums, u: users }).from(albums).innerJoin(users, eq(users.id, albums.userId)).where(eq(albums.id, id)).limit(1);
  return row ?? null;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await load((await params).id);
  if (!r || r.a.status !== 'approved') return { title: 'อัลบั้ม', robots: { index: false } };
  const cov = (await coversFor([r.a.id], new Map([[r.a.id, r.a.coverImageId]]))).get(r.a.id);
  return { title: r.a.title, description: r.a.description || `อัลบั้มโดย ${r.u.displayName}`, openGraph: cov ? { images: [imgSrc(cov, 'thumb')] } : undefined };
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const row = await load((await params).id); if (!row) notFound();
  const { a, u } = row; const me = await currentUser();
  const owner = !!me && me.id === a.userId; const admin = me?.role === 'admin';
  const all = await db.select().from(images).where(eq(images.albumId, a.id)).orderBy(asc(images.id));
  const approved = all.filter((i) => i.status === 'approved');
  const publicNow = a.status === 'approved' && approved.length > 0;
  if (!publicNow && !owner && !admin) notFound();
  const shown = owner || admin ? all : approved;
  const pending = all.filter((i) => i.status === 'pending').length;
  const cat = CATEGORIES.find((c) => c[0] === a.category)?.[1];
  return (
    <div className="space-y-6">
      <nav className="text-sm text-muted"><Link href="/gallery" className="hover:text-ink">แกลเลอรี</Link> / <Link href={`/gallery?tab=all&cat=${a.category}`} className="hover:text-ink">{cat}</Link></nav>
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold leading-tight">{a.featured && <Star className="mr-2 inline size-6 text-brand" />}{a.title}</h1>
        <p className="text-sm text-muted">โดย <Link href={`/u/${u.username}`} className="font-semibold hover:text-brand">{u.displayName}</Link> · {approved.length} รูป{cat ? ` · ${cat}` : ''}</p>
        {a.description && <p className="max-w-2xl text-sm">{a.description}</p>}
        {a.albumUrl && <a href={a.albumUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted underline hover:text-ink"><ExternalLink className="size-3" />ดูอัลบั้มต้นฉบับใน Google Photos</a>}
      </header>
      {(a.status !== 'approved' || pending > 0) && (owner || admin) && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">{a.status === 'hidden' ? 'อัลบั้มนี้ถูกซ่อนจากแกลเลอรี' : a.status === 'pending' ? 'อัลบั้มนี้รออนุมัติจากทีมงาน (เห็นเฉพาะเจ้าของและแอดมิน)' : `มีรูปใหม่ ${pending} รูปรออนุมัติ`}</p>}
      {(owner || admin) && (
        <div className="flex flex-wrap items-center gap-2">
          {owner && <Link href={`/gallery/upload?album=${a.id}`} className="btn btn-primary !py-2 text-sm"><Plus className="size-4" />เพิ่มรูปในอัลบั้มนี้</Link>}
          {admin && (a.status !== 'approved' || pending > 0) && <form action={reviewAlbum.bind(null, a.id, 'approved')}><button className="btn btn-primary !py-2 text-sm">อนุมัติ{pending > 0 ? ` (${pending} รูป)` : ''}</button></form>}
          {admin && a.status === 'approved' && <form action={toggleAlbumFeatured.bind(null, a.id)}><button className="btn btn-ghost !py-2 text-sm">{a.featured ? '★ เอาออกจากผลงานคัดสรร' : '☆ เพิ่มในผลงานคัดสรร'}</button></form>}
          {admin && a.status !== 'hidden' && <form action={reviewAlbum.bind(null, a.id, 'hidden')}><button className="btn btn-ghost !py-2 text-sm text-red-500">ซ่อนอัลบั้ม</button></form>}
          <form action={deleteAlbum.bind(null, a.id)} className="ml-auto"><button className="btn btn-ghost !py-2 text-sm text-red-500"><Trash2 className="size-4" />ลบอัลบั้ม</button></form>
        </div>
      )}
      {(owner || admin) && <AlbumEdit id={a.id} title={a.title} description={a.description} />}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((i) => (
          <li key={i.id}><Link href={`/gallery/${i.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-surface2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc(i, 'thumb')} referrerPolicy="no-referrer" alt={i.caption || `${a.title} รูปที่ ${i.id}`} loading="lazy" decoding="async" className="size-full object-cover object-[50%_35%] transition duration-500 group-hover:scale-105" />
            {i.status !== 'approved' && <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">{i.status === 'pending' ? 'รออนุมัติ' : 'ซ่อน'}</span>}
            {a.coverImageId === i.id && <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-bold text-white">ปก</span>}
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
