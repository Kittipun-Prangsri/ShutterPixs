import Link from 'next/link';
import { sql } from 'drizzle-orm';
import { ArrowRight, CalendarCheck } from 'lucide-react';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { threadRows } from '@/lib/queries';
import { ThreadCard } from '@/components/ThreadCard';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [cats, latest, [stats]] = await Promise.all([
    db.select({ id: categories.id, slug: categories.slug, name: categories.name, emoji: categories.emoji, color: categories.color, description: categories.description,
      count: sql<number>`(select count(*)::int from board.threads t where t.category_id = ${categories.id})` }).from(categories).orderBy(categories.position),
    threadRows({ limit: 20 }),
    db.execute<{ users: number; threads: number; posts: number }>(sql`select (select count(*)::int from board.users) users, (select count(*)::int from board.threads) threads, (select count(*)::int from board.posts where not deleted) posts`).then((r) => ('rows' in r ? r.rows : r) as { users: number; threads: number; posts: number }[]),
  ]);
  return (
    <div className="space-y-10">
      <section className="card relative overflow-hidden p-8 sm:p-12">
        <div className="absolute -right-20 -top-20 size-72 rounded-full bg-gradient-to-br from-brand to-brand2 opacity-20 blur-3xl" />
        <h1 className="relative max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          ชุมชนของคนรัก<span className="bg-gradient-to-r from-brand to-brand2 bg-clip-text text-transparent">การถ่ายภาพ</span>
        </h1>
        <p className="relative mt-3 max-w-xl text-muted">แบ่งปันผลงาน ถามตอบเทคนิค หาช่างภาพ และจองคิวได้ในที่เดียว</p>
        <div className="relative mt-6 flex flex-wrap gap-3">
          <Link href="/new" className="btn btn-primary">ตั้งกระทู้ใหม่ <ArrowRight className="size-4" /></Link>
          <Link href="/booking" className="btn btn-ghost"><CalendarCheck className="size-4" />จองช่างภาพ</Link>
        </div>
        <dl className="relative mt-8 flex gap-8 text-sm">
          {[['สมาชิก', stats?.users], ['กระทู้', stats?.threads], ['การตอบกลับ', stats?.posts]].map(([k, v]) => (
            <div key={String(k)}><dd className="text-2xl font-extrabold">{Number(v ?? 0).toLocaleString('th-TH')}</dd><dt className="text-muted">{k}</dt></div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-4 text-xl font-bold">หมวดหมู่</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <Link key={c.id} href={`/c/${c.slug}`} className="card rise flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `color-mix(in srgb, ${c.color} 18%, transparent)` }}>{c.emoji}</span>
              <span className="min-w-0"><span className="block font-bold">{c.name}</span><span className="block truncate text-sm text-muted">{c.description}</span></span>
              <span className="ml-auto rounded-full bg-surface2 px-2.5 py-1 text-xs font-semibold text-muted">{c.count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="latest">
        <h2 id="latest" className="mb-4 text-xl font-bold">กระทู้ล่าสุด</h2>
        <div className="space-y-3">
          {latest.length ? latest.map((t) => <ThreadCard key={t.id} t={t} />) : <p className="card p-8 text-center text-muted">ยังไม่มีกระทู้ — เป็นคนแรกที่ตั้งกระทู้เลย!</p>}
        </div>
      </section>
    </div>
  );
}
