import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { albums } from '@/db/schema';
import { CATEGORY_KEYS } from './images';

type Me = { id: string; role: string };

/**
 * Resolve the target album for an upload/import from the form: albumId = "new" (needs albumTitle + category) or the id of one of the
 * caller's OWN albums. Admin-created albums go live immediately; members' new albums wait for approval.
 */
export async function resolveAlbum(me: Me, fd: FormData, albumUrl: string | null = null): Promise<{ ok: true; id: number; category: string; imageStatus: 'approved' | 'pending'; created: boolean; albumStatus: string } | { ok: false; error: string }> {
  const imageStatus = me.role === 'admin' ? 'approved' : 'pending';
  const pick = String(fd.get('albumId') ?? 'new');
  if (pick !== 'new') {
    const id = Number(pick);
    const [a] = Number.isInteger(id) ? await db.select().from(albums).where(and(eq(albums.id, id), eq(albums.userId, me.id))).limit(1) : [];
    if (!a) return { ok: false, error: 'ไม่พบอัลบั้มของคุณ' };
    return { ok: true, id: a.id, category: a.category, imageStatus, created: false, albumStatus: a.status };
  }
  const title = String(fd.get('albumTitle') ?? '').trim().slice(0, 80);
  if (!title) return { ok: false, error: 'ตั้งชื่ออัลบั้มใหม่ หรือเลือกเพิ่มเข้าอัลบั้มเดิมของคุณ' };
  const category = String(fd.get('category') ?? '');
  if (!CATEGORY_KEYS.includes(category)) return { ok: false, error: 'เลือกหมวดหมู่ภาพ' };
  const status = me.role === 'admin' ? 'approved' : 'pending';
  const [a] = await db.insert(albums).values({ userId: me.id, title, category, description: String(fd.get('albumDesc') ?? '').trim().slice(0, 300), status, albumUrl }).returning({ id: albums.id });
  return { ok: true, id: a.id, category, imageStatus, created: true, albumStatus: status };
}
