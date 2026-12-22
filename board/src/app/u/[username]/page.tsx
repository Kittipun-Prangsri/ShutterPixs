import { notFound } from 'next/navigation';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { users, albums } from '@/db/schema';
import { coversFor } from '@/lib/albumqueries';
import { AlbumCard } from '@/components/AlbumCard';
import { threadRows } from '@/lib/queries';
import { Avatar } from '@/components/Avatar';
import { ThreadCard } from '@/components/ThreadCard';
export const dynamic = 'force-dynamic';

export default async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const [u] = await db.select({ id: users.id, username: users.username, displayName: users.displayName, bio: users.bio, role: users.role, createdAt: users.createdAt }).from(users).where(eq(users.username, username.toLowerCase())).limit(1);
  if (!u) notFound();
  const [{ n }] = await db.select({ n: sql<number>`(select count(*)::int from board.posts where author_id = ${u.id} and not deleted)` }).from(users).limit(1);
  const rows = await threadRows({ authorId: u.id, limit: 30 });
  const al = await db.select({ a: albums, n: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id and i.status = 'approved')` }).from(albums)
    .where(and(eq(albums.userId, u.id), sql`(board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'approved'))`)).orderBy(desc(albums.createdAt)).limit(24);
  const covers = await coversFor(al.map((r) => r.a.id), new Map(al.map((r) => [r.a.id, r.a.coverImageId])));
  return (
    <div className="space-y-6">
      <header className="card flex items-center gap-5 p-6">
        <Avatar name={u.displayName} username={u.username} size={72} />
        <div><h1 className="text-2xl font-extrabold">{u.displayName}</h1><p className="text-muted">@{u.username}{u.role !== 'user' && <span className="ml-2 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">{u.role}</span>}</p>
          <p className="mt-1 text-sm text-muted">{rows.length} กระทู้ · {n} ตอบกลับ · สมาชิกตั้งแต่ {u.createdAt.toLocaleDateString('th-TH', { year: 'numeric', month: 'long' })}</p></div>
      </header>
      {al.length > 0 && <section className="space-y-3"><h2 className="text-xl font-bold">อัลบั้ม</h2><ul className="grid grid-cols-2 gap-4 md:grid-cols-4">{al.map(({ a, n }) => <li key={a.id}><AlbumCard id={a.id} title={a.title} owner={u.displayName} category={a.category} count={n} cover={covers.get(a.id)} featured={a.featured} /></li>)}</ul></section>}
      <div className="space-y-3">{rows.map((t) => <ThreadCard key={t.id} t={t} />)}</div>
    </div>
  );
}
