import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { desc, eq } from 'drizzle-orm';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { db } from '@/db';
import { organizers, images } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { priceRange, typeLabel } from '@/lib/organizers';
export const dynamic = 'force-dynamic';

async function load(slug: string) {
  const [o] = await db.select().from(organizers).where(eq(organizers.slug, slug)).limit(1);
  return o ?? null;
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const o = await load((await params).slug);
  if (!o || o.status !== 'approved') return { title: 'ออแกไนซ์', robots: { index: false } };
  return { title: o.name, description: o.bio.slice(0, 150) || `ออแกไนซ์ ${o.province}` };
}

export default async function OrganizerPage({ params }: { params: Promise<{ slug: string }> }) {
  const o = await load((await params).slug);
  if (!o) notFound();
  const me = await currentUser();
  const isOwner = me?.id === o.ownerId, isAdmin = me?.role === 'admin';
  // Unapproved profiles are visible only to the owner and admin (preview).
  if (o.status !== 'approved' && !isOwner && !isAdmin) notFound();
  const pics = await db.select().from(images).where(eq(images.organizerId, o.id)).orderBy(desc(images.createdAt));
  const price = priceRange(o.priceMin, o.priceMax);
  const primary = o.lineUrl ? { href: o.lineUrl, label: 'สอบถามทาง LINE', icon: MessageCircle }
    : o.phone ? { href: `tel:${o.phone.replace(/[^0-9+]/g, '')}`, label: `โทร ${o.phone}`, icon: Phone }
    : o.facebookUrl ? { href: o.facebookUrl, label: 'สอบถามทาง Facebook', icon: MessageCircle } : null;
  const links: [string, string, string][] = [['facebook', o.facebookUrl, 'Facebook'], ['instagram', o.instagramUrl, 'Instagram']].filter((x) => x[1]) as [string, string, string][];
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {o.status !== 'approved' && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">ตัวอย่างโปรไฟล์ (สถานะ: {o.status}) — ยังไม่แสดงต่อสาธารณะ</p>
      )}
      <nav className="text-sm text-muted"><Link href="/organizers" className="hover:text-ink">ออแกไนซ์</Link> / {o.name}</nav>
      <header className="card space-y-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-extrabold">{o.name}</h1>
            {o.province && <p className="mt-1 flex items-center gap-1 text-muted"><MapPin className="size-4" />{o.province}</p>}
          </div>
          {isOwner && <Link href="/organizers/me" className="btn btn-ghost !py-2 text-sm">แก้ไขโปรไฟล์</Link>}
        </div>
        <p className="flex flex-wrap gap-2">{o.eventTypes.map((t) => <span key={t} className="rounded-full bg-surface2 px-3 py-1 text-sm">{typeLabel(t)}</span>)}</p>
        {price && <p className="text-lg font-bold text-brand">{price}</p>}
        {o.bio && <p className="whitespace-pre-line leading-relaxed">{o.bio}</p>}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {primary && <a href={primary.href} target={primary.href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer nofollow" className="btn btn-primary"><primary.icon className="size-4" />{primary.label}</a>}
          {o.phone && primary?.label.startsWith('สอบถาม') && <a href={`tel:${o.phone.replace(/[^0-9+]/g, '')}`} className="btn btn-ghost"><Phone className="size-4" />{o.phone}</a>}
          {links.map(([k, href, label]) => <a key={k} href={href} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-ghost">{label}</a>)}
        </div>
      </header>
      <section aria-labelledby="work">
        <h2 id="work" className="mb-3 text-xl font-bold">ผลงาน ({pics.length})</h2>
        {pics.length ? (
          <ul className="columns-2 gap-3 md:columns-3 [&>li]:mb-3">
            {pics.map((i) => (
              <li key={i.id} className="break-inside-avoid">
                <Link href={`/gallery/${i.id}`} className="group relative block overflow-hidden rounded-2xl bg-surface2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/media/${i.thumbKey}`} alt={i.caption || `ผลงานของ ${o.name}`} width={640} height={Math.round((640 * i.height) / i.width)} loading="lazy" className="h-auto w-full transition duration-500 group-hover:scale-105" />
                  {i.caption && <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white transition group-hover:translate-y-0">{i.caption}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="card p-8 text-center text-muted">ยังไม่มีผลงาน</p>}
      </section>
    </div>
  );
}
