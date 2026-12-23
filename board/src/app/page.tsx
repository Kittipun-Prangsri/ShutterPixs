import Link from 'next/link';
import { desc, eq, sql } from 'drizzle-orm';
import { ArrowRight, Camera, ChevronRight, ListChecks } from 'lucide-react';
import { db } from '@/db';
import { categories, images, packages } from '@/db/schema';
import { threadRows } from '@/lib/queries';
import { baht } from '@/lib/format';
import { site } from '@/lib/site';
import { imagePublic, approvedCards } from '@/lib/organizers';
import { OrgCard } from '@/components/OrgCard';
import { ThreadCard } from '@/components/ThreadCard';
import { Contact } from '@/components/Contact';
import { ReviewsSection } from '@/components/ReviewsSection';
import { imgSrc } from '@/lib/imgsrc';
import { HeroSlides } from '@/components/HeroSlides';
import { pricedGroups } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

// Work-type cards (Nimman-style): label, emoji, gradient
// `cats` = gallery categories whose photos can illustrate the card; `href` = where "ดูแพ็กเกจ" goes (the matching rate-card group).
const WORK: Record<string, { label: string; emoji: string; grad: string; cats: string[]; href: string }> = {
  wedding: { label: 'งานแต่ง', emoji: '💍', grad: 'linear-gradient(135deg,#6b4f33,#a98a62)', cats: ['wedding', 'prewedding'], href: '/pricing#wedding-1' },
  graduation: { label: 'งานรับปริญญา', emoji: '🎓', grad: 'linear-gradient(135deg,#1d4a52,#2f6b72)', cats: ['graduation'], href: '/pricing' },
  ordination: { label: 'งานบวช', emoji: '🙏', grad: 'linear-gradient(135deg,#7a6020,#b8944d)', cats: ['ordination'], href: '/pricing#ordination' },
  event: { label: 'งานอีเวนต์', emoji: '🎉', grad: 'linear-gradient(135deg,#2c4a5e,#5d8aa3)', cats: ['other'], href: '/pricing#event' },
  other: { label: 'พอร์ตเทรต / อื่น ๆ', emoji: '📷', grad: 'linear-gradient(135deg,#4a4540,#7d756b)', cats: ['portrait', 'other'], href: '/booking' },
};

export default async function Home() {
  const [cats, latest, [stats], landscape, starts, featuredOrgs] = await Promise.all([
    db.select({ id: categories.id, slug: categories.slug, name: categories.name, emoji: categories.emoji, color: categories.color, description: categories.description,
      count: sql<number>`(select count(*)::int from board.threads t where t.category_id = board.categories.id)` }).from(categories).orderBy(categories.position),
    threadRows({ limit: 20 }),
    db.execute<{ users: number; threads: number; posts: number }>(sql`select (select count(*)::int from board.users) users, (select count(*)::int from board.threads) threads, (select count(*)::int from board.posts where not deleted) posts`).then((r) => ('rows' in r ? r.rows : r) as { users: number; threads: number; posts: number }[]),
    db.select({ key: images.key, thumbKey: images.thumbKey, externalUrl: images.externalUrl }).from(images).where(sql`(${imagePublic}) and (board.images.hero_pinned or board.images.width >= board.images.height * 1.3)`).orderBy(sql`board.images.hero_pinned desc`, sql`exists (select 1 from board.albums fa where fa.id = board.images.album_id and fa.featured) desc`, sql`(${images.category} = 'wedding') desc`, desc(images.createdAt)).limit(5), // admin-pinned first, then landscape only (portrait shots get their faces cropped in the wide cover)
    db.select({ type: packages.eventType, from: sql<number>`min(${packages.price})::int` }).from(packages).where(eq(packages.active, true)).groupBy(packages.eventType),
    approvedCards({ featuredOnly: true, limit: 3 }),
  ]);
  // No landscape photos yet → fall back to any public photo (cropped toward the top, where faces usually are).
  const heroes = landscape.length ? landscape : await db.select({ key: images.key, thumbKey: images.thumbKey, externalUrl: images.externalUrl }).from(images).where(imagePublic).orderBy(desc(images.createdAt)).limit(5);
  const order = Object.keys(WORK);
  // One cover photo per work type: pinned first, then photos from featured albums, then newest; landscape only (the card is wide).
  const coverRows = await db.select({ category: images.category, key: images.key, thumbKey: images.thumbKey, externalUrl: images.externalUrl }).from(images)
    .where(sql`(${imagePublic}) and board.images.width >= board.images.height * 1.2`)
    .orderBy(sql`board.images.hero_pinned desc`, sql`exists (select 1 from board.albums fa where fa.id = board.images.album_id and fa.featured) desc`, desc(images.createdAt)).limit(120).catch(() => []);
  const cover = (type: string) => coverRows.find((r) => WORK[type].cats.includes(r.category));
  const work = starts.filter((w) => WORK[w.type]).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  const prices = (await pricedGroups()).flatMap((g) => g.pkgs.map((p) => p.price));
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const ld = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', name: 'Shutter Pix Wedding Studio', url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    description: 'บริการถ่ายภาพงานแต่ง งานบวช และรับปริญญา', image: `${siteUrl}/brand/og.png`, logo: `${siteUrl}/brand/logo-full.png`, telephone: site.phone || undefined,
    priceRange: `฿${Math.min(...prices).toLocaleString('en-US')}–฿${Math.max(...prices).toLocaleString('en-US')}`, areaServed: 'TH',
    sameAs: [site.facebook, site.instagram, site.line, site.tiktok].filter(Boolean),
  };
  return (
    <div className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <section className="card relative overflow-hidden !p-0">
        <div className="relative aspect-[4/3] sm:aspect-[16/7]">
          {heroes.length ? (
            <HeroSlides slides={heroes.map((h) => ({ src: imgSrc(h, 'full'), alt: 'ผลงานเด่น' }))} />
          ) : (
            <div className="absolute inset-0 grid place-items-center" style={{ background: 'linear-gradient(135deg,#1d4a52,#7a5a3a)' }}><Camera className="size-16 text-white/40" /></div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10">
            <h1 className="sr-only">{site.name} — {site.tagline}</h1>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-full-white.png" alt={site.name} width={864} height={840} className="h-36 w-auto drop-shadow-[0_2px_12px_rgba(0,0,0,.35)] sm:h-52" />
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/booking" className="btn bg-white !text-[#1d4a52] hover:brightness-95">จองช่างภาพ <ArrowRight className="size-4" /></Link>
              <Link href="/gallery" className="btn border border-white/50 text-white hover:bg-white/10">ดูแกลเลอรี</Link>
            </div>
          </div>
        </div>
      </section>

      {work.length > 0 && (
        <section aria-labelledby="work">
          <h2 id="work" className="mb-4 text-2xl font-extrabold text-brand">เลือกประเภทงาน</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {work.map((w) => (
              <Link key={w.type} href={WORK[w.type].href} className="group relative isolate flex min-h-44 flex-col justify-end overflow-hidden rounded-3xl p-6 text-white shadow-lg ring-1 ring-black/5 transition hover:-translate-y-1" style={{ background: WORK[w.type].grad }}>
                {(() => { const c = cover(w.type); return c ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc(c, 'thumb')} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 size-full object-cover object-[50%_30%] transition duration-500 group-hover:scale-105" />
                    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/30 to-black/5" />
                  </>) : null; })()}
                <div className="text-2xl font-extrabold drop-shadow">{WORK[w.type].label} {WORK[w.type].emoji}</div>
                <div className="mt-2 text-sm text-white/90 drop-shadow">เริ่มต้น {baht(w.from).replace('฿', '')} บาท</div>
                <div className="mt-5 flex items-center gap-2 text-sm font-medium"><ListChecks className="size-4" />ดูแพ็กเกจ<ChevronRight className="ml-auto size-5 transition group-hover:translate-x-1" /></div>
              </Link>
            ))}
          </div>
          <Contact className="mt-8" />
        </section>
      )}

      {featuredOrgs.length > 0 && (
        <section aria-labelledby="orgs">
          <div className="mb-4 flex items-end gap-3"><h2 id="orgs" className="text-2xl font-extrabold text-brand">ออแกไนซ์แนะนำ</h2>
            <Link href="/organizers" className="ml-auto text-sm text-brand underline">ดูทั้งหมด</Link></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featuredOrgs.map((o) => <OrgCard key={o.id} o={o} />)}</div>
        </section>
      )}

      <ReviewsSection />

      <section aria-labelledby="board-h" className="space-y-6">
        <div className="flex flex-wrap items-end gap-4">
          <div><h2 id="board-h" className="text-2xl font-extrabold text-brand">ชุมชนช่างภาพ</h2>
            <p className="text-sm text-muted">{[['สมาชิก', stats?.users], ['กระทู้', stats?.threads], ['ตอบกลับ', stats?.posts]].map(([k, v]) => `${Number(v ?? 0).toLocaleString('th-TH')} ${k}`).join(' · ')}</p></div>
          <Link href="/new" className="btn btn-primary ml-auto">ตั้งกระทู้ใหม่</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <Link key={c.id} href={`/c/${c.slug}`} className="card rise flex items-center gap-4 !rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-brand">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `color-mix(in srgb, ${c.color} 18%, transparent)` }}>{c.emoji}</span>
              <span className="min-w-0"><span className="block font-bold">{c.name}</span><span className="block truncate text-sm text-muted">{c.description}</span></span>
              <span className="ml-auto rounded-full bg-surface2 px-2.5 py-1 text-xs font-semibold text-muted">{c.count}</span>
            </Link>
          ))}
        </div>
        <h3 className="pt-2 text-lg font-bold">กระทู้ล่าสุด</h3>
        <div className="space-y-3">
          {latest.length ? latest.map((t) => <ThreadCard key={t.id} t={t} />) : <p className="card p-8 text-center text-muted">ยังไม่มีกระทู้ — เป็นคนแรกที่ตั้งกระทู้เลย!</p>}
        </div>
      </section>
    </div>
  );
}
