import 'server-only';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { albums, organizers, users } from '@/db/schema';
import { likePattern } from './cleanq';
import { coversFor } from './albumqueries';
import { approvedCards } from './organizers';

/** Same visibility rule as /gallery: approved album that has at least one approved photo. */
const publicAlbum = sql`(board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'approved'))`;

/** Public search over albums + organizers. Only content a visitor could already browse to is ever returned. */
export async function searchAlbums(q: string, limit = 12) {
  const like = likePattern(q);
  const rows = await db.select({ a: albums, name: users.displayName, n: sql<number>`(select count(*)::int from board.images i where i.album_id = board.albums.id and i.status = 'approved')` })
    .from(albums).innerJoin(users, eq(users.id, albums.userId))
    .where(and(publicAlbum, or(ilike(albums.title, like), ilike(albums.description, like))))
    .orderBy(desc(albums.createdAt)).limit(limit);
  const covers = await coversFor(rows.map((r) => r.a.id), new Map(rows.map((r) => [r.a.id, r.a.coverImageId])));
  return rows.map((r) => ({ ...r, cover: covers.get(r.a.id) }));
}
export async function searchOrganizers(q: string, limit = 6) {
  const like = likePattern(q);
  const ids = await db.select({ id: organizers.id }).from(organizers)
    .where(and(eq(organizers.status, 'approved'), or(ilike(organizers.name, like), ilike(organizers.bio, like), ilike(organizers.province, like)))).limit(limit);
  if (!ids.length) return [];
  const want = new Set(ids.map((r) => r.id));
  return (await approvedCards({ limit: 200 })).filter((o) => want.has(o.id)).slice(0, limit);
}
