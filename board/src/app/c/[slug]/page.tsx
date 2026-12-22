import { notFound } from 'next/navigation';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { threadRows } from '@/lib/queries';
import { ThreadCard } from '@/components/ThreadCard';

export const dynamic = 'force-dynamic';
const PAGE = 20;

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [cat] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  if (!cat) notFound();
  const rows = await threadRows({ categoryId: cat.id, limit: PAGE + 1, offset: (page - 1) * PAGE });
  return (
    <div className="space-y-6">
      <header className="card flex items-center gap-4 p-6">
        <span className="grid size-14 place-items-center rounded-2xl text-3xl" style={{ background: `color-mix(in srgb, ${cat.color} 18%, transparent)` }}>{cat.emoji}</span>
        <div><h1 className="text-2xl font-extrabold">{cat.name}</h1><p className="text-muted">{cat.description}</p></div>
        <Link href={`/new?category=${cat.id}`} className="btn btn-primary ml-auto">ตั้งกระทู้</Link>
      </header>
      <div className="space-y-3">{rows.slice(0, PAGE).map((t) => <ThreadCard key={t.id} t={t} />)}
        {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีกระทู้ในหมวดนี้</p>}</div>
      <nav className="flex justify-between">
        {page > 1 ? <Link className="btn btn-ghost" href={`?page=${page - 1}`}>← ก่อนหน้า</Link> : <span />}
        {rows.length > PAGE && <Link className="btn btn-ghost" href={`?page=${page + 1}`}>ถัดไป →</Link>}
      </nav>
    </div>
  );
}
