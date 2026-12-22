import 'server-only';
import { and, arrayContains, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { organizers } from '@/db/schema';

export const ORG_EVENT_TYPES = [['wedding', '💍 งานแต่ง'], ['ordination', '🙏 งานบวช'], ['event', '🎉 อีเวนต์/งานเลี้ยง'], ['other', '✨ อื่น ๆ']] as const;
export const ORG_EVENT_KEYS = ORG_EVENT_TYPES.map((t) => t[0]) as string[];
export const MAX_ORG_IMAGES = 60;

/**
 * SQL fragment: image is publicly visible only if it is not an organizer image, or its organizer is approved.
 * Columns are fully qualified so it is safe in both single-table and joined selects.
 */
export const imagePublic = sql`(board.images.status = 'approved' and (board.images.organizer_id is null or exists (select 1 from board.organizers o where o.id = board.images.organizer_id and o.status = 'approved')))`;

export const myOrganizer = async (userId: string) => (await db.select().from(organizers).where(eq(organizers.ownerId, userId)).limit(1))[0] ?? null;
export const approvedBySlug = async (slug: string) => (await db.select().from(organizers).where(and(eq(organizers.slug, slug), eq(organizers.status, 'approved'))).limit(1))[0] ?? null;
export const approvedList = () => db.select().from(organizers).where(eq(organizers.status, 'approved')).orderBy(desc(organizers.featured), desc(organizers.updatedAt));

export const priceRange = (min: number | null, max: number | null) => {
  const f = (n: number) => `฿${n.toLocaleString('th-TH')}`;
  if (min !== null && max !== null) return `${f(min)} – ${f(max)}`;
  if (min !== null) return `เริ่มต้น ${f(min)}`;
  if (max !== null) return `ไม่เกิน ${f(max)}`;
  return '';
};
export const typeLabel = (k: string) => ORG_EVENT_TYPES.find((t) => t[0] === k)?.[1] ?? k;

/** Approved organizers with a cover (latest portfolio photo) and photo count. Column refs are fully qualified (single-table select). */
export function approvedCards(opts: { type?: string; province?: string; featuredOnly?: boolean; limit?: number; offset?: number } = {}) {
  const conds = [eq(organizers.status, 'approved')];
  if (opts.type && ORG_EVENT_KEYS.includes(opts.type)) conds.push(arrayContains(organizers.eventTypes, [opts.type]));
  if (opts.province) conds.push(eq(organizers.province, opts.province));
  if (opts.featuredOnly) conds.push(eq(organizers.featured, true));
  return db.select({
    id: organizers.id, slug: organizers.slug, name: organizers.name, province: organizers.province, eventTypes: organizers.eventTypes,
    priceMin: organizers.priceMin, priceMax: organizers.priceMax, featured: organizers.featured,
    cover: sql<string | null>`(select i.thumb_key from board.images i where i.organizer_id = board.organizers.id order by i.created_at desc limit 1)`,
    photos: sql<number>`(select count(*)::int from board.images i where i.organizer_id = board.organizers.id)`,
  }).from(organizers).where(and(...conds)).orderBy(desc(organizers.featured), desc(organizers.updatedAt)).limit(opts.limit ?? 24).offset(opts.offset ?? 0);
}
export type OrgCard = Awaited<ReturnType<typeof approvedCards>>[number];

export const provinces = async () =>
  (await db.selectDistinct({ p: organizers.province }).from(organizers).where(eq(organizers.status, 'approved')).orderBy(organizers.province)).map((r) => r.p).filter(Boolean);
