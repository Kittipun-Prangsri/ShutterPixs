import 'server-only';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { images } from '@/db/schema';

/** Photos a visitor can see inside albums. */
export const photoOk = (col = 'board.images.status') => `${col} = 'approved'`;

type CoverRow = { id: number; albumId: number | null; key: string; thumbKey: string; externalUrl: string | null; width: number; height: number };
/** Cover per album: the chosen cover if it is still approved, otherwise the first approved photo. */
export async function coversFor(albumIds: number[], chosen: Map<number, number | null>, anyStatus = false) {
  const out = new Map<number, CoverRow>();
  if (!albumIds.length) return out;
  const rows = await db.select({ id: images.id, albumId: images.albumId, key: images.key, thumbKey: images.thumbKey, externalUrl: images.externalUrl, width: images.width, height: images.height })
    .from(images).where(anyStatus ? inArray(images.albumId, albumIds) : and(inArray(images.albumId, albumIds), eq(images.status, 'approved'))).orderBy(asc(images.id));
  for (const r of rows) { if (!r.albumId) continue; if (!out.has(r.albumId) || r.id === chosen.get(r.albumId)) out.set(r.albumId, r); }
  return out;
}
