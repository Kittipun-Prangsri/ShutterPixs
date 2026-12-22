'use server';
import { fstr, formObj } from '@/lib/cleanq';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { and, eq, sql } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db } from '@/db';
import { invitations, invitationRsvps } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { rateLimit, clientIp } from '@/lib/rate';
import { notify } from '@/lib/notify';
import { isValidDate } from '@/lib/dates';
import { THEMES, MAX_INVITATIONS, MAX_RSVPS, safeUrl, rsvpAccepting } from '@/lib/invitations';
import type { FormState } from './actions';

const s = (fd: FormData, k: string, max: number) => fstr(fd.get(k) ?? '').trim().slice(0, max);

function parseFields(fd: FormData) {
  const groom = s(fd, 'groom', 60), bride = s(fd, 'bride', 60), venue = s(fd, 'venue', 160), eventDate = s(fd, 'eventDate', 10);
  if (!groom || !bride || !venue) return { error: 'กรอกชื่อเจ้าบ่าว เจ้าสาว และสถานที่' };
  if (!isValidDate(eventDate)) return { error: 'วันที่ไม่ถูกต้อง' };
  const eventTime = s(fd, 'eventTime', 5); if (eventTime && !/^\d{2}:\d{2}$/.test(eventTime)) return { error: 'เวลาไม่ถูกต้อง' };
  const rawMap = s(fd, 'mapUrl', 500); const mapUrl = rawMap ? safeUrl(rawMap) : '';
  if (rawMap && !mapUrl) return { error: 'ลิงก์แผนที่ต้องขึ้นต้นด้วย http:// หรือ https://' };
  const theme = THEMES.some((t) => t[0] === fd.get('theme')) ? fstr(fd.get('theme')) : 'rose';
  return { v: { groom, bride, venue, eventDate, eventTime, mapUrl, message: s(fd, 'message', 600), theme } };
}

export async function createInvitation(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  const f = parseFields(fd); if (!f.v) return { error: f.error };
  if (!rateLimit(`inv:${me.id}`, 10, 60 * 60_000)) return { error: 'สร้างถี่เกินไป รอสักครู่' };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(invitations).where(eq(invitations.ownerId, me.id));
  if (n >= MAX_INVITATIONS) return { error: `สร้างการ์ดได้สูงสุด ${MAX_INVITATIONS} ใบ ลบใบเก่าก่อน` };
  const [row] = await db.insert(invitations).values({ ownerId: me.id, slug: randomBytes(8).toString('base64url'), ...f.v }).returning({ id: invitations.id });
  revalidatePath('/invitations');
  redirect(`/invitations/${row.id}`);
}

/** Edit keeps the same slug, so links already sent on LINE keep working. */
export async function updateInvitation(id: number, _: FormState, fd: FormData): Promise<FormState> {
  const inv = await owned(id); if (!inv) return { error: 'ไม่พบการ์ด' };
  const f = parseFields(fd); if (!f.v) return { error: f.error };
  if (!rateLimit(`invedit:${inv.ownerId}`, 30, 60 * 60_000)) return { error: 'แก้ไขถี่เกินไป รอสักครู่' };
  await db.update(invitations).set(f.v).where(eq(invitations.id, id));
  revalidatePath(`/i/${inv.slug}`); revalidatePath(`/invitations/${id}`);
  redirect(`/invitations/${id}`);
}

async function owned(id: number) {
  const me = await currentUser(); if (!me || !Number.isInteger(id)) return null;
  const [row] = await db.select().from(invitations).where(and(eq(invitations.id, id), eq(invitations.ownerId, me.id))).limit(1);
  return row ?? null;
}

export async function toggleRsvp(id: number) {
  const inv = await owned(id); if (!inv) return;
  await db.update(invitations).set({ rsvpOpen: !inv.rsvpOpen }).where(eq(invitations.id, id));
  revalidatePath(`/invitations/${id}`); revalidatePath(`/i/${inv.slug}`);
}

export async function deleteInvitation(id: number) {
  const inv = await owned(id); if (!inv) return;
  await db.delete(invitations).where(eq(invitations.id, id));
  revalidatePath('/invitations'); redirect('/invitations');
}

/** Public: guests answer without an account. Rate-limited per IP+card and capped per card. */
export async function submitRsvp(slug: string, _: FormState, fd: FormData): Promise<FormState> {
  const [inv] = await db.select().from(invitations).where(eq(invitations.slug, String(slug).slice(0, 40))).limit(1);
  if (!inv || !rsvpAccepting(inv)) return { error: 'ปิดรับการตอบรับแล้ว' };
  if (!rateLimit(`rsvp:${await clientIp()}:${inv.id}`, 8, 60 * 60_000)) return { error: 'ส่งบ่อยเกินไป ลองใหม่ภายหลัง' };
  const name = s(fd, 'name', 60); if (!name) return { error: 'กรุณากรอกชื่อ' };
  const attending = fd.get('attending') === 'yes';
  const guests = attending ? Math.min(10, Math.max(1, Math.trunc(Number(fd.get('guests')) || 1))) : 0;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(invitationRsvps).where(eq(invitationRsvps.invitationId, inv.id));
  if (n >= MAX_RSVPS) return { error: 'มีผู้ตอบรับครบแล้ว' };
  await db.insert(invitationRsvps).values({ invitationId: inv.id, name, attending, guests, note: s(fd, 'note', 200) });
  await notify(inv.ownerId, 'rsvp', `มีผู้ตอบรับการ์ดเชิญ ${inv.groom} & ${inv.bride} ใหม่ — ดูรายชื่อทั้งหมด`, `/invitations/${inv.id}`).catch(() => {});
  revalidatePath(`/invitations/${inv.id}`);
  return { ok: attending ? 'ขอบคุณที่ตอบรับ แล้วพบกันในงานนะคะ 💐' : 'ขอบคุณที่แจ้งให้ทราบค่ะ' };
}
