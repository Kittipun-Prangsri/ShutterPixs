import type { MetadataRoute } from 'next';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { albums, threads, organizers } from '@/db/schema';
export const dynamic = 'force-dynamic'; // reads the DB at request time, so builds never need a database

const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed = ['/', '/pricing', '/wedding', '/gallery', '/booking', '/booking/calendar', '/organizers'].map((p) => ({ url: base + p, changeFrequency: 'weekly' as const, priority: p === '/' ? 1 : 0.8 }));
  try {
    const [al, org, th] = await Promise.all([
      db.select({ id: albums.id, at: albums.createdAt }).from(albums).where(sql`(board.albums.status = 'approved' and exists (select 1 from board.images i where i.album_id = board.albums.id and i.status = 'approved'))`).orderBy(desc(albums.createdAt)).limit(1000),
      db.select({ slug: organizers.slug, at: organizers.updatedAt }).from(organizers).where(eq(organizers.status, 'approved')).limit(1000),
      db.select({ id: threads.id, at: threads.lastActivityAt }).from(threads).orderBy(desc(threads.lastActivityAt)).limit(1000),
    ]);
    return [...fixed,
      ...al.map((a) => ({ url: `${base}/gallery/album/${a.id}`, lastModified: a.at, priority: 0.6 })),
      ...org.map((o) => ({ url: `${base}/organizers/${o.slug}`, lastModified: o.at, priority: 0.6 })),
      ...th.map((t) => ({ url: `${base}/t/${t.id}`, lastModified: t.at, priority: 0.4 }))];
  } catch { return fixed; }
}
