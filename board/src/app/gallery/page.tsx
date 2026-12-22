import Link from 'next/link';
import type { Metadata } from 'next';
import { and, desc, eq } from 'drizzle-orm';
import { imagePublic } from '@/lib/organizers';
import { Upload } from 'lucide-react';
import { db } from '@/db';
import { images, users } from '@/db/schema';
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/images';
import { imgSrc } from '@/lib/imgsrc';
export const metadata: Metadata = { title: 'แกลเลอรี' };
export const dynamic = 'force-dynamic';
const PAGE = 30;

export default async function Gallery({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const sp = await searchParams;
  const cat = CATEGORY_KEYS.includes(sp.cat ?? '') ? sp.cat! : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = await db.select({ i: images, name: users.displayName }).from(images).innerJoin(users, eq(users.id, images.userId))
    .where(cat ? and(eq(images.category, cat), imagePublic) : imagePublic).orderBy(desc(images.createdAt)).limit(PAGE + 1).offset((page - 1) * PAGE);
  const q = (p: number) => `?${new URLSearchParams({ ...(cat ? { cat } : {}), page: String(p) })}`;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-3xl font-extrabold">แกลเลอรี</h1><p className="text-muted">ผลงานจากสมาชิกในชุมชน</p></div>
        <div className="ml-auto flex flex-wrap gap-2"><Link href="/gallery/import" className="btn btn-ghost">นำเข้าจาก Google Photos</Link><Link href="/gallery/upload" className="btn btn-primary"><Upload className="size-4" />อัปโหลดรูป</Link></div>
      </header>
      <nav aria-label="หมวดภาพ" className="flex flex-wrap gap-2 text-sm">
        <Link href="/gallery" className={`rounded-full px-3.5 py-1.5 font-semibold ${!cat ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>ทั้งหมด</Link>
        {CATEGORIES.map(([k, label]) => <Link key={k} href={`?cat=${k}`} className={`rounded-full px-3.5 py-1.5 font-semibold ${cat === k ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>{label}</Link>)}
      </nav>
      {rows.length ? (
        <ul className="columns-2 gap-3 md:columns-3 lg:columns-4 [&>li]:mb-3">
          {rows.slice(0, PAGE).map(({ i, name }) => (
            <li key={i.id} className="break-inside-avoid">
              <Link href={`/gallery/${i.id}`} className="group relative block overflow-hidden rounded-2xl bg-surface2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgSrc(i, 'thumb')} referrerPolicy="no-referrer" alt={i.caption || `ภาพโดย ${name}`} width={640} height={Math.round((640 * i.height) / i.width)} loading="lazy" decoding="async" className="h-auto w-full transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white transition group-hover:translate-y-0">{i.caption || name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="card p-10 text-center text-muted">ยังไม่มีรูปในหมวดนี้ — เป็นคนแรกที่อัปโหลดเลย!</p>}
      <nav className="flex justify-between">
        {page > 1 ? <Link className="btn btn-ghost" href={q(page - 1)}>← ก่อนหน้า</Link> : <span />}
        {rows.length > PAGE && <Link className="btn btn-ghost" href={q(page + 1)}>ถัดไป →</Link>}
      </nav>
    </div>
  );
}
