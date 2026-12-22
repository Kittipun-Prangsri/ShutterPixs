import 'server-only';
import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { cleanQ } from './cleanq';
import { threads, categories, users } from '@/db/schema';

export function threadRows(opts: { categoryId?: number; authorId?: string; q?: string; limit?: number; offset?: number }) {
  const conds: SQL[] = [];
  if (opts.categoryId) conds.push(eq(threads.categoryId, opts.categoryId));
  if (opts.authorId) conds.push(eq(threads.authorId, opts.authorId));
  const q = cleanQ(opts.q);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, '\\$&')}%`;
    conds.push(or(ilike(threads.title, like), ilike(threads.body, like))!);
  }
  return db.select({
    id: threads.id, title: threads.title, body: threads.body, pinned: threads.pinned, locked: threads.locked, views: threads.views,
    createdAt: threads.createdAt, lastActivityAt: threads.lastActivityAt,
    catSlug: categories.slug, catName: categories.name, catEmoji: categories.emoji, catColor: categories.color,
    authorName: users.displayName, authorUsername: users.username,
    replies: sql<number>`(select count(*)::int from board.posts p where p.thread_id = ${threads.id} and not p.deleted)`,
    likes: sql<number>`(select count(*)::int from board.thread_likes l where l.thread_id = ${threads.id})`,
  }).from(threads)
    .innerJoin(categories, eq(categories.id, threads.categoryId))
    .innerJoin(users, eq(users.id, threads.authorId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(threads.pinned), desc(threads.lastActivityAt))
    .limit(opts.limit ?? 20).offset(opts.offset ?? 0);
}
export type ThreadRow = Awaited<ReturnType<typeof threadRows>>[number];
