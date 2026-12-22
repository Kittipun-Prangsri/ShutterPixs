import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { asc, eq, sql } from 'drizzle-orm';
import { Heart, Lock, Pin, Trash2 } from 'lucide-react';
import { db } from '@/db';
import { threads, posts, users, categories, threadLikes } from '@/db/schema';
import { currentUser, isMod } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Avatar } from '@/components/Avatar';
import { Markdown } from '@/components/Markdown';
import { Form, Field } from '@/components/Form';
import { createPost, toggleThreadLike, togglePostLike, modThread, deletePost } from '../../actions';

export const dynamic = 'force-dynamic';

async function load(id: number) {
  const [t] = await db.select({ t: threads, c: categories, a: users }).from(threads)
    .innerJoin(categories, eq(categories.id, threads.categoryId)).innerJoin(users, eq(users.id, threads.authorId)).where(eq(threads.id, id)).limit(1);
  return t;
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = Number((await params).id); const r = Number.isInteger(id) ? await load(id) : null;
  return { title: r?.t.title ?? 'ไม่พบกระทู้', description: r?.t.body.slice(0, 150) };
}

export default async function ThreadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reply?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const row = await load(id); if (!row) notFound();
  const me = await currentUser();
  await db.update(threads).set({ views: sql`${threads.views} + 1` }).where(eq(threads.id, id));
  const replyTo = Number((await searchParams).reply) || undefined;

  const list = await db.select({
    p: posts, a: users,
    likes: sql<number>`(select count(*)::int from board.post_likes l where l.post_id = ${posts.id})`,
    liked: me ? sql<boolean>`exists(select 1 from board.post_likes l where l.post_id = ${posts.id} and l.user_id = ${me.id})` : sql<boolean>`false`,
  }).from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(eq(posts.threadId, id)).orderBy(asc(posts.createdAt));
  const [{ n: tLikes }] = await db.select({ n: sql<number>`count(*)::int` }).from(threadLikes).where(eq(threadLikes.threadId, id));
  const tLiked = me ? (await db.select().from(threadLikes).where(sql`${threadLikes.threadId} = ${id} and ${threadLikes.userId} = ${me.id}`)).length > 0 : false;
  const { t, c, a } = row;
  const byId = new Map(list.map((x) => [x.p.id, x]));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav className="text-sm text-muted"><Link href="/" className="hover:text-ink">บอร์ด</Link> / <Link href={`/c/${c.slug}`} className="hover:text-ink">{c.emoji} {c.name}</Link></nav>
      <article className="card p-6 sm:p-8">
        <div className="mb-2 flex gap-2 text-xs">{t.pinned && <span className="inline-flex items-center gap-1 text-brand"><Pin className="size-3" />ปักหมุด</span>}{t.locked && <span className="inline-flex items-center gap-1 text-muted"><Lock className="size-3" />ล็อก</span>}</div>
        <h1 className="text-2xl font-extrabold leading-snug sm:text-3xl">{t.title}</h1>
        <div className="mt-4 flex items-center gap-3">
          <Avatar name={a.displayName} username={a.username} size={40} />
          <div className="text-sm"><Link href={`/u/${a.username}`} className="font-semibold hover:text-brand">{a.displayName}</Link><div className="text-muted">{timeAgo(t.createdAt)} · {t.views + 1} ครั้ง</div></div>
        </div>
        <div className="mt-5"><Markdown>{t.body}</Markdown></div>
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <form action={toggleThreadLike.bind(null, id)}><button className={`btn btn-ghost !py-2 ${tLiked ? 'text-brand2' : ''}`} aria-pressed={tLiked}><Heart className={`size-4 ${tLiked ? 'fill-current' : ''}`} />{tLikes}</button></form>
          {isMod(me) && <>
            <form action={modThread.bind(null, id, 'pin')}><button className="btn btn-ghost !py-2 text-sm">{t.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}</button></form>
            <form action={modThread.bind(null, id, 'lock')}><button className="btn btn-ghost !py-2 text-sm">{t.locked ? 'ปลดล็อก' : 'ล็อก'}</button></form>
          </>}
        </div>
      </article>

      <h2 className="text-lg font-bold">{list.filter((x) => !x.p.deleted).length} การตอบกลับ</h2>
      <div className="space-y-3">
        {list.map(({ p, a: au, likes, liked }) => (
          <article key={p.id} id={`p${p.id}`} className="card flex gap-3 p-4">
            <Avatar name={au.displayName} username={au.username} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm"><Link href={`/u/${au.username}`} className="font-semibold hover:text-brand">{au.displayName}</Link><span className="text-muted">{timeAgo(p.createdAt)}</span></div>
              {p.parentId && byId.get(p.parentId) && <a href={`#p${p.parentId}`} className="mt-1 block truncate rounded-lg bg-surface2 px-2 py-1 text-xs text-muted">↩ {byId.get(p.parentId)!.a.displayName}: {byId.get(p.parentId)!.p.deleted ? '(ลบแล้ว)' : byId.get(p.parentId)!.p.body.slice(0, 80)}</a>}
              {p.deleted ? <p className="mt-2 text-sm italic text-muted">ข้อความนี้ถูกลบแล้ว</p> : <div className="mt-1"><Markdown>{p.body}</Markdown></div>}
              {!p.deleted && (
                <div className="mt-2 flex items-center gap-1 text-sm">
                  <form action={togglePostLike.bind(null, p.id, id)}><button className={`btn !px-2 !py-1 text-xs ${liked ? 'text-brand2' : 'text-muted'}`} aria-pressed={liked}><Heart className={`size-3.5 ${liked ? 'fill-current' : ''}`} />{likes}</button></form>
                  <Link href={`?reply=${p.id}#reply`} className="btn !px-2 !py-1 text-xs text-muted">ตอบ</Link>
                  {me && (me.id === p.authorId || isMod(me)) && <form action={deletePost.bind(null, p.id, id)}><button aria-label="ลบ" className="btn !px-2 !py-1 text-xs text-muted hover:text-red-500"><Trash2 className="size-3.5" /></button></form>}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      <section id="reply" className="card p-5">
        {!me ? <p className="text-center text-muted"><Link href="/login" className="text-brand underline">เข้าสู่ระบบ</Link> เพื่อร่วมสนทนา</p>
          : t.locked && !isMod(me) ? <p className="text-center text-muted">กระทู้นี้ถูกล็อก</p>
          : (
            <Form action={createPost} submit="ตอบกลับ">
              <input type="hidden" name="threadId" value={id} />
              {replyTo && byId.has(replyTo) && <><input type="hidden" name="parentId" value={replyTo} /><p className="text-sm text-muted">ตอบถึง {byId.get(replyTo)!.a.displayName} · <Link href="?#reply" className="text-brand">ยกเลิก</Link></p></>}
              <Field label="ข้อความ (รองรับ Markdown)"><textarea name="body" required rows={4} className="input" /></Field>
            </Form>
          )}
      </section>
    </div>
  );
}
