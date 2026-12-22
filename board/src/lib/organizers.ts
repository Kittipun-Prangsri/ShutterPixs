import 'server-only';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { organizers } from '@/db/schema';

export const ORG_EVENT_TYPES = [['wedding', '💍 งานแต่ง'], ['ordination', '🙏 งานบวช'], ['event', '🎉 อีเวนต์/งานเลี้ยง'], ['other', '✨ อื่น ๆ']] as const;
export const ORG_EVENT_KEYS = ORG_EVENT_TYPES.map((t) => t[0]) as string[];
export const MAX_ORG_IMAGES = 60;

/**
 * SQL fragment: image is publicly visible only if it is not an organizer image, or its organizer is approved.
 * Columns are fully qualified so it is safe in both single-table and joined selects.
 */
export const imagePublic = sql`(board.images.organizer_id is null or exists (select 1 from board.organizers o where o.id = board.images.organizer_id and o.status = 'approved'))`;

export const myOrganizer = async (userId: string) => (await db.select().from(organizers).where(eq(organizers.ownerId, userId)).limit(1))[0] ?? null;
export const approvedBySlug = async (slug: string) => (await db.select().from(organizers).where(and(eq(organizers.slug, slug), eq(organizers.status, 'approved'))).limit(1))[0] ?? null;
export const approvedList = () => db.select().from(organizers).where(eq(organizers.status, 'approved')).orderBy(desc(organizers.featured), desc(organizers.updatedAt));
