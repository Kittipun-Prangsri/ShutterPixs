'use server';
import { fstr, formObj } from '@/lib/cleanq';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/db';
import { users, threads, posts, threadLikes, postLikes, packages, bookings, bookingBlocks } from '@/db/schema';
import { DAILY_CAPACITY, ACTIVE } from '@/lib/availability';
import { isValidDate, todayTH, addMonths, MAX_MONTHS_AHEAD } from '@/lib/dates';
import { createSession, destroySession, currentUser, hashPassword, verifyPassword, isMod } from '@/lib/auth';
import { rateLimit, clientIp } from '@/lib/rate';

export type FormState = { error?: string; ok?: string } | undefined;

const ip = clientIp;
const first = (e: z.ZodError) => e.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง';

// ───────── Auth ─────────
const registerSchema = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9_]{3,20}$/, 'ชื่อผู้ใช้ 3-20 ตัว (a-z, 0-9, _)').transform((s) => s.toLowerCase()),
  email: z.string().trim().email('อีเมลไม่ถูกต้อง').toLowerCase(),
  password: z.string().min(8, 'รหัสผ่านอย่างน้อย 8 ตัวอักษร').max(100),
  displayName: z.string().trim().min(1, 'กรอกชื่อที่แสดง').max(40),
});

import { safeNext } from '@/lib/next-path';
import { resolveAlbum } from '@/lib/albums';
import { notify, notifyAdmins } from '@/lib/notify';
import { newBookingFlex } from '@/lib/lineflex';
import { pushAdmin } from '@/lib/line';

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  if (!rateLimit(`reg:${await ip()}`, 5, 60 * 60_000)) return { error: 'สมัครบ่อยเกินไป ลองใหม่ภายหลัง' };
  const p = registerSchema.safeParse(formObj(fd));
  if (!p.success) return { error: first(p.error) };
  const { username, email, password, displayName } = p.data;
  const dup = await db.select({ id: users.id }).from(users).where(sql`${users.username} = ${username} or ${users.email} = ${email}`).limit(1);
  if (dup.length) return { error: 'ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้แล้ว' };
  // first account becomes admin
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const [u] = await db.insert(users).values({ username, email, displayName, passwordHash: await hashPassword(password), role: n === 0 ? 'admin' : 'user' }).returning({ id: users.id });
  await createSession(u.id);
  redirect(safeNext(fd.get('next')));
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const id = fstr(fd.get('id') ?? '').trim().toLowerCase();
  const password = fstr(fd.get('password') ?? '');
  if (!rateLimit(`login:${await ip()}:${id}`, 8, 10 * 60_000)) return { error: 'พยายามเข้าสู่ระบบบ่อยเกินไป ลองใหม่ใน 10 นาที' };
  const [u] = await db.select().from(users).where(sql`${users.username} = ${id} or ${users.email} = ${id}`).limit(1);
  // compare even when user is missing to keep timing similar
  const ok = await verifyPassword(password, u?.passwordHash ?? '$2a$11$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi');
  if (!u || !ok) return { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
  await createSession(u.id);
  redirect(safeNext(fd.get('next')));
}

export async function logout() { await destroySession(); redirect('/'); }

// ───────── Threads & posts ─────────
const threadSchema = z.object({
  categoryId: z.coerce.number().int().positive('เลือกหมวดหมู่'),
  title: z.string().trim().min(5, 'หัวข้ออย่างน้อย 5 ตัวอักษร').max(140),
  body: z.string().trim().min(10, 'เนื้อหาอย่างน้อย 10 ตัวอักษร').max(20000),
});

export async function createThread(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser();
  if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  if (!rateLimit(`thread:${me.id}`, 5, 10 * 60_000)) return { error: 'โพสต์ถี่เกินไป รอสักครู่' };
  const p = threadSchema.safeParse(formObj(fd));
  if (!p.success) return { error: first(p.error) };
  const [t] = await db.insert(threads).values({ ...p.data, authorId: me.id }).returning({ id: threads.id });
  revalidatePath('/');
  redirect(`/t/${t.id}`);
}

export async function createPost(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser();
  if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  if (!rateLimit(`post:${me.id}`, 15, 5 * 60_000)) return { error: 'ตอบถี่เกินไป รอสักครู่' };
  const p = z.object({
    threadId: z.coerce.number().int().positive(),
    body: z.string().trim().min(1, 'พิมพ์ข้อความก่อน').max(10000),
    parentId: z.coerce.number().int().positive().optional().catch(undefined),
  }).safeParse(formObj(fd));
  if (!p.success) return { error: first(p.error) };
  const [t] = await db.select().from(threads).where(eq(threads.id, p.data.threadId)).limit(1);
  if (!t) return { error: 'ไม่พบกระทู้' };
  if (t.locked && !isMod(me)) return { error: 'กระทู้นี้ถูกล็อก' };
  await db.insert(posts).values({ threadId: t.id, authorId: me.id, body: p.data.body, parentId: p.data.parentId ?? null });
  await db.update(threads).set({ lastActivityAt: new Date() }).where(eq(threads.id, t.id));
  revalidatePath(`/t/${t.id}`);
  return { ok: 'ตอบกลับแล้ว' };
}

export async function toggleThreadLike(threadId: number) {
  const me = await currentUser(); if (!me) redirect('/login');
  const key = and(eq(threadLikes.userId, me.id), eq(threadLikes.threadId, threadId));
  const del = await db.delete(threadLikes).where(key).returning();
  if (!del.length) await db.insert(threadLikes).values({ userId: me.id, threadId }).onConflictDoNothing();
  revalidatePath(`/t/${threadId}`);
}
export async function togglePostLike(postId: number, threadId: number) {
  const me = await currentUser(); if (!me) redirect('/login');
  const key = and(eq(postLikes.userId, me.id), eq(postLikes.postId, postId));
  const del = await db.delete(postLikes).where(key).returning();
  if (!del.length) await db.insert(postLikes).values({ userId: me.id, postId }).onConflictDoNothing();
  revalidatePath(`/t/${threadId}`);
}

export async function modThread(threadId: number, action: 'pin' | 'lock') {
  const me = await currentUser(); if (!isMod(me)) return;
  const col = action === 'pin' ? sql`pinned = not pinned` : sql`locked = not locked`;
  await db.execute(sql`update board.threads set ${col} where id = ${threadId}`);
  revalidatePath(`/t/${threadId}`); revalidatePath('/');
}
export async function deletePost(postId: number, threadId: number) {
  const me = await currentUser(); if (!me) return;
  const [p] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!p || (p.authorId !== me.id && !isMod(me))) return;
  await db.update(posts).set({ deleted: true }).where(eq(posts.id, postId));
  revalidatePath(`/t/${threadId}`);
}

// ───────── Booking module ─────────
const bookingSchema = z.object({
  packageId: z.coerce.number().int().positive('เลือกแพ็กเกจ'),
  customerName: z.string().trim().min(2, 'กรอกชื่อ').max(80),
  customerPhone: z.string().trim().regex(/^[0-9+\-\s]{9,15}$/, 'เบอร์โทรไม่ถูกต้อง'),
  customerLineId: z.string().trim().max(50).optional(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'เลือกวันที่'),
  details: z.string().trim().max(2000).optional(),
  hostName: z.string().trim().max(120).optional(),
  eventName: z.string().trim().max(120).optional(),
  eventTime: z.string().trim().max(200).optional(),
  venue: z.string().trim().max(300).optional(),
});

export async function createBooking(_: FormState, fd: FormData): Promise<FormState> {
  // Anti-bot: a filled honeypot or a submit < 2s after the form rendered is never a person. Generic message, no hint.
  const opened = Number(fd.get('ts'));
  if (fstr(fd.get('website') ?? '').trim() || (Number.isFinite(opened) && opened > 0 && Date.now() - opened < 2000)) return { error: 'ไม่สามารถส่งคำขอได้ กรุณาลองอีกครั้ง' };
  if (!rateLimit(`book:${await ip()}`, 5, 60 * 60_000)) return { error: 'จองถี่เกินไป ลองใหม่ภายหลัง' };
  const p = bookingSchema.safeParse(formObj(fd));
  if (!p.success) return { error: first(p.error) };
  const { eventDate } = p.data;
  if (!isValidDate(eventDate)) return { error: 'วันที่ไม่ถูกต้อง' };
  if (eventDate < todayTH()) return { error: 'ไม่สามารถจองวันที่ผ่านมาแล้ว' };
  if (eventDate > `${addMonths(todayTH().slice(0, 7), MAX_MONTHS_AHEAD)}-28`) return { error: `จองล่วงหน้าได้ไม่เกิน ${MAX_MONTHS_AHEAD} เดือน` };
  const [pkg] = await db.select().from(packages).where(and(eq(packages.id, p.data.packageId), eq(packages.active, true))).limit(1);
  if (!pkg) return { error: 'ไม่พบแพ็กเกจนี้' };
  const me = await currentUser();
  const day = eventDate.replaceAll('-', '');
  const payCfg = await getPaymentConfig();
  const deposit = depositFor(pkg.price, payCfg.depositPercent, payCfg.depositFixed);

  // Check capacity and insert atomically. The advisory lock serialises concurrent bookings for the same date,
  // so two customers can never both take the last slot.
  for (let i = 0; i < 5; i++) {
    const id = `SP-${day}-${randomInt(100000, 999999)}`;
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'booking:' + eventDate}))`);
      const [blk] = await tx.select().from(bookingBlocks).where(eq(bookingBlocks.date, eventDate)).limit(1);
      if (blk) return 'blocked' as const;
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(bookings).where(and(eq(bookings.eventDate, eventDate), inArray(bookings.status, [...ACTIVE])));
      if (n >= DAILY_CAPACITY) return 'full' as const;
      const r = await tx.insert(bookings).values({
        id, userId: me?.id ?? null, packageId: pkg.id, customerName: p.data.customerName, customerPhone: p.data.customerPhone,
        customerLineId: p.data.customerLineId || null, eventType: pkg.eventType, eventDate,
        totalPrice: pkg.price, depositAmount: deposit, details: p.data.details ?? '',
        hostName: p.data.hostName ?? '', eventName: p.data.eventName ?? '', eventTime: p.data.eventTime ?? '', venue: p.data.venue ?? '',
      }).onConflictDoNothing().returning({ id: bookings.id });
      return r.length ? ('ok' as const) : ('retry' as const);
    });
    if (result === 'blocked') return { error: 'วันนี้ช่างภาพไม่รับงาน กรุณาเลือกวันอื่น (ดูปฏิทินคิวว่าง)' };
    if (result === 'full') return { error: 'วันนี้คิวเต็มแล้ว กรุณาเลือกวันอื่น (ดูปฏิทินคิวว่าง)' };
    if (result === 'ok') {
      // Best effort: a notification failure must never undo a successful booking.
      await notifyAdmins('booking-new', `คำขอจองใหม่ ${pkg.name} วันที่ ${eventDate} โดย ${p.data.customerName}`, `/booking/admin#${id}`).catch(() => {});
      await pushAdmin(`📸 คำขอจองใหม่ ${id}\nแพ็กเกจ: ${pkg.name} (฿${pkg.price.toLocaleString('th-TH')})\nวันที่: ${eventDate}\nลูกค้า: ${p.data.customerName} · ${p.data.customerPhone}${p.data.customerLineId ? ` · LINE ${p.data.customerLineId}` : ''}${p.data.details ? `\nรายละเอียด: ${p.data.details.slice(0, 300)}` : ''}`, newBookingFlex({ id, pkg: pkg.name, price: pkg.price, deposit, date: eventDate, name: p.data.customerName, phone: p.data.customerPhone, lineId: p.data.customerLineId, details: p.data.details }, process.env.NEXT_PUBLIC_SITE_URL || ''));
      redirect(`/booking/success?id=${id}&t=${await payToken(id)}`);
    }
  }
  return { error: 'ระบบไม่สามารถสร้างรหัสจองได้ กรุณาลองอีกครั้ง' };
}

const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const digits = (s: string) => s.replace(/\D/g, '');

/** Customer self-service: needs BOTH booking id and the phone used, so ids can't be enumerated. */
export async function lookupBooking(_: FormState, fd: FormData): Promise<FormState> {
  if (!rateLimit(`lookup:${await ip()}`, 10, 10 * 60_000)) return { error: 'ค้นหาถี่เกินไป ลองใหม่ใน 10 นาที' };
  const id = fstr(fd.get('id') ?? '').trim().toUpperCase().slice(0, 30);
  const phone = digits(fstr(fd.get('phone') ?? ''));
  const notFound = { error: 'ไม่พบรายการ ตรวจสอบรหัสจองและเบอร์โทรอีกครั้ง' };
  if (!id || phone.length < 9) return notFound;
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!b || digits(b.customerPhone) !== phone) return notFound;
  const [pkg] = await db.select({ name: packages.name }).from(packages).where(eq(packages.id, b.packageId)).limit(1);
  let queue = '';
  if (b.status === 'pending' || b.status === 'confirmed') {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(bookings)
      .where(and(eq(bookings.eventDate, b.eventDate), inArray(bookings.status, [...ACTIVE]), sql`${bookings.createdAt} <= ${b.createdAt}`));
    queue = ` · เป็นคิวที่ ${n} ของวันที่ ${b.eventDate}`;
  }
  return { ok: `${b.id}: ${STATUS_TH[b.status]} · ${pkg?.name ?? ''} · งานวันที่ ${b.eventDate} · ฿${b.totalPrice.toLocaleString('th-TH')}${queue}` };
}

/** A signed-in customer cancels their OWN booking while it is still pending/confirmed. Frees the date; admins are told. */
export async function cancelMyBooking(id: string) {
  const me = await currentUser(); if (!me) return;
  const [b] = await db.update(bookings).set({ status: 'cancelled' })
    .where(and(eq(bookings.id, id), eq(bookings.userId, me.id), inArray(bookings.status, ['pending', 'confirmed'])))
    .returning({ eventDate: bookings.eventDate, name: bookings.customerName });
  if (b) {
    await notifyAdmins('booking-cancel', `ลูกค้ายกเลิกการจอง ${id} (วันที่ ${b.eventDate}) โดย ${b.name}`, `/booking/admin#${id}`).catch(() => {});
    await pushAdmin(`❌ ลูกค้ายกเลิกการจอง ${id}\nวันที่: ${b.eventDate}\nลูกค้า: ${b.name}`);
  }
  revalidatePath('/booking/mine'); revalidatePath('/booking/admin'); revalidatePath('/booking/calendar');
}

export async function blockDate(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (me?.role !== 'admin') return { error: 'ไม่มีสิทธิ์' };
  const date = fstr(fd.get('date') ?? ''); const reason = fstr(fd.get('reason') ?? '').trim().slice(0, 100);
  if (!isValidDate(date)) return { error: 'วันที่ไม่ถูกต้อง' };
  await db.insert(bookingBlocks).values({ date, reason }).onConflictDoUpdate({ target: bookingBlocks.date, set: { reason } });
  revalidatePath('/booking/admin'); revalidatePath('/booking/calendar');
  return { ok: `ปิดรับวันที่ ${date} แล้ว` };
}
export async function unblockDate(date: string) {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  await db.delete(bookingBlocks).where(eq(bookingBlocks.date, date));
  revalidatePath('/booking/admin'); revalidatePath('/booking/calendar');
}

export async function setBookingStatus(id: string, status: 'pending' | 'confirmed' | 'completed' | 'cancelled') {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  const [b] = await db.update(bookings).set({ status }).where(eq(bookings.id, id)).returning({ userId: bookings.userId, eventDate: bookings.eventDate });
  if (b?.userId) await notify(b.userId, 'booking-status', `การจอง ${id} (วันที่ ${b.eventDate}) สถานะ: ${STATUS_TH[status]}`, '/booking/status').catch(() => {});
  revalidatePath('/booking/admin');
}

/** Admin records money received for a booking (deposit/full). Clamped to 0..totalPrice so the books can't go negative or over. */
export async function setBookingPaid(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (me?.role !== 'admin') return { error: 'ไม่มีสิทธิ์' };
  const id = fstr(fd.get('id') ?? '').slice(0, 30);
  const raw = Number(fstr(fd.get('paid') ?? '').replace(/,/g, '').trim());
  if (!id || !Number.isFinite(raw) || raw < 0) return { error: 'จำนวนเงินไม่ถูกต้อง' };
  const [cur] = await db.select({ total: bookings.totalPrice }).from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!cur) return { error: 'ไม่พบรายการจอง' };
  const paid = Math.min(Math.round(raw), cur.total);
  await db.update(bookings).set({ paidAmount: paid }).where(eq(bookings.id, id));
  revalidatePath('/booking/admin'); revalidatePath('/booking/mine'); revalidatePath('/admin');
  return { ok: `บันทึกยอดชำระ ฿${paid.toLocaleString('th-TH')} แล้ว` };
}

// ───────── Gallery ─────────
import { images } from '@/db/schema';
import { processAndStore, CATEGORY_KEYS, MAX_BYTES } from '@/lib/images';
import { remove } from '@/lib/storage';
import { depositFor, getPaymentConfig } from '@/lib/site-settings';
import { payToken } from '@/lib/paytoken';
import { organizers, albums } from '@/db/schema';
import { MAX_ORG_IMAGES } from '@/lib/organizers';

export async function uploadImages(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser();
  if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  const caption = fstr(fd.get('caption') ?? '').trim().slice(0, 200);
  const files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: 'เลือกรูปอย่างน้อย 1 รูป' };
  if (files.length > 12) return { error: 'อัปโหลดได้ครั้งละไม่เกิน 12 รูป' };
  if (!rateLimit(`upload:${me.id}`, 40, 10 * 60_000 )) return { error: 'อัปโหลดถี่เกินไป รอสักครู่' };
  // Optional: upload into the caller's own organizer portfolio (never someone else's), capped per profile.
  let organizerId: number | null = null;
  const orgField = Number(fd.get('organizerId'));
  if (orgField) {
    const [o] = await db.select().from(organizers).where(and(eq(organizers.id, orgField), eq(organizers.ownerId, me.id))).limit(1);
    if (!o) return { error: 'ไม่พบโปรไฟล์ออแกไนซ์ของคุณ' };
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(images).where(eq(images.organizerId, o.id));
    if (n + files.length > MAX_ORG_IMAGES) return { error: `โปรไฟล์อัปโหลดรูปได้สูงสุด ${MAX_ORG_IMAGES} รูป (ตอนนี้มี ${n})` };
    organizerId = o.id;
  }
  // Gallery photos go into an album. Members' photos wait for admin approval; admin uploads and organizer-portfolio photos
  // (gated by the organizer approval, no album) go live.
  let category = fstr(fd.get('category') ?? ''); let albumId: number | null = null; let status: 'approved' | 'pending' = 'approved'; let albumNew = false;
  if (!organizerId) {
    if (!CATEGORY_KEYS.includes(category) && fstr(fd.get('albumId') ?? 'new') === 'new') return { error: 'เลือกหมวดหมู่ภาพ' };
    const al = await resolveAlbum(me, fd); if (!al.ok) return { error: al.error };
    albumId = al.id; category = al.category; status = al.imageStatus; albumNew = al.created;
  } else if (!CATEGORY_KEYS.includes(category)) return { error: 'เลือกหมวดหมู่ภาพ' };
  let ok = 0; const failed: string[] = [];
  for (const f of files) {
    if (f.size > MAX_BYTES) { failed.push(`${f.name} (เกิน 15MB)`); continue; }
    try {
      const r = await processAndStore(Buffer.from(await f.arrayBuffer()));
      await db.insert(images).values({ userId: me.id, category, caption, organizerId, albumId, status, ...r });
      ok++;
    } catch (e) { failed.push(`${f.name} (${e instanceof Error && e.message.startsWith('รองรับ') ? e.message : 'ไฟล์ไม่ถูกต้อง'})`); }
  }
  revalidatePath('/gallery');
  if (!ok && albumNew && albumId) await db.delete(albums).where(eq(albums.id, albumId)); // nothing uploaded → don't leave an empty album behind
  if (ok && status === 'pending') await notifyAdmins('image-pending', 'มีอัลบั้ม/รูปในแกลเลอรีรออนุมัติ', '/gallery/review').catch(() => {});
  if (!ok) return { error: `อัปโหลดไม่สำเร็จ: ${failed.join(', ')}` };
  if (failed.length) return { ok: `สำเร็จ ${ok} รูป · ไม่สำเร็จ: ${failed.join(', ')}` };
  redirect(organizerId ? '/organizers/me' : status === 'pending' ? '/gallery/mine?sent=1' : `/gallery/album/${albumId}`);
}

export async function deleteImage(id: number) {
  const me = await currentUser(); if (!me) return;
  const [img] = await db.select().from(images).where(eq(images.id, id)).limit(1);
  if (!img || (img.userId !== me.id && !isMod(me))) return;
  await db.delete(images).where(eq(images.id, id));
  await remove(img.key); await remove(img.thumbKey);
  revalidatePath('/gallery');
  redirect(img.albumId ? `/gallery/album/${img.albumId}` : '/gallery');
}

// ───────── Google Photos album import (hotlink only — no files are downloaded or stored) ─────────
import { fetchAlbum } from '@/lib/gphotos';

export async function importAlbum(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser();
  if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  if (fd.get('rights') !== 'on') return { error: 'กรุณายืนยันว่าคุณเป็นเจ้าของรูปหรือได้รับอนุญาตให้เผยแพร่' };
  if (!rateLimit(`gpimport:${me.id}`, 6, 60 * 60_000)) return { error: 'นำเข้าถี่เกินไป รอสักครู่' };
  const caption = fstr(fd.get('caption') ?? '').trim().slice(0, 200);
  const album = await fetchAlbum(fstr(fd.get('url') ?? ''));
  if (!album.ok) return { error: album.error };
  const al = await resolveAlbum(me, fd, album.albumUrl); if (!al.ok) return { error: al.error };
  const rows = album.images.map((x) => ({ userId: me.id, category: al.category, caption, albumId: al.id, key: '', thumbKey: '', bytes: 0, width: x.width, height: x.height, externalUrl: x.url, albumUrl: album.albumUrl, status: al.imageStatus }));
  const ins = await db.insert(images).values(rows).onConflictDoNothing().returning({ id: images.id });
  revalidatePath('/gallery');
  if (!ins.length) { if (al.created) await db.delete(albums).where(eq(albums.id, al.id)); return { error: 'รูปในอัลบั้มนี้ถูกนำเข้าไว้แล้วทั้งหมด' }; }
  if (me.role !== 'admin') { await notifyAdmins('image-pending', 'มีอัลบั้ม/รูปในแกลเลอรีรออนุมัติ', '/gallery/review').catch(() => {}); redirect('/gallery/mine?sent=1'); }
  redirect(`/gallery/album/${al.id}`);
}

/** Admin only: pin/unpin a photo as a homepage cover slide (pinned photos come first, even if portrait). */
export async function toggleHeroPin(id: number) {
  const me = await currentUser(); if (me?.role !== 'admin' || !Number.isInteger(id)) return;
  await db.update(images).set({ heroPinned: sql`not ${images.heroPinned}` }).where(eq(images.id, id));
  revalidatePath('/'); revalidatePath(`/gallery/${id}`);
}

/** Admin: approve / hide a gallery photo. The owner is told about the decision. */
export async function reviewImage(id: number, decision: 'approved' | 'hidden') {
  const me = await currentUser(); if (me?.role !== 'admin' || !Number.isInteger(id) || !['approved', 'hidden'].includes(decision)) return;
  const [img] = await db.update(images).set({ status: decision, ...(decision === 'hidden' ? { featured: false, heroPinned: false } : {}) }).where(eq(images.id, id)).returning({ userId: images.userId });
  if (img && img.userId !== me.id) {
    await notify(img.userId, 'image-review', decision === 'approved' ? 'รูปของคุณได้รับการอนุมัติและแสดงในแกลเลอรีแล้ว' : 'รูปของคุณถูกซ่อนจากแกลเลอรี', decision === 'approved' ? `/gallery/${id}` : '/gallery/mine').catch(() => {});
  }
  revalidatePath('/gallery'); revalidatePath('/gallery/review'); revalidatePath('/'); revalidatePath(`/gallery/${id}`);
}

/** Admin: add/remove an album in the curated "ผลงานคัดสรร" tab (only approved albums can be featured). */
export async function toggleAlbumFeatured(id: number) {
  const me = await currentUser(); if (me?.role !== 'admin' || !Number.isInteger(id)) return;
  await db.update(albums).set({ featured: sql`not ${albums.featured}` }).where(and(eq(albums.id, id), eq(albums.status, 'approved')));
  revalidatePath('/gallery'); revalidatePath(`/gallery/album/${id}`); revalidatePath('/');
}

/** Admin: approve (also approves the album's pending photos) or hide a whole album. The owner is notified. */
export async function reviewAlbum(id: number, decision: 'approved' | 'hidden') {
  const me = await currentUser(); if (me?.role !== 'admin' || !Number.isInteger(id) || !['approved', 'hidden'].includes(decision)) return;
  const [al] = await db.update(albums).set({ status: decision, ...(decision === 'hidden' ? { featured: false } : {}) }).where(eq(albums.id, id)).returning({ userId: albums.userId, title: albums.title });
  if (!al) return;
  if (decision === 'approved') await db.update(images).set({ status: 'approved' }).where(and(eq(images.albumId, id), eq(images.status, 'pending')));
  else await db.update(images).set({ status: 'hidden', heroPinned: false }).where(eq(images.albumId, id));
  if (al.userId !== me.id) await notify(al.userId, 'album-review', decision === 'approved' ? `อัลบั้ม "${al.title}" ได้รับการอนุมัติและแสดงในแกลเลอรีแล้ว` : `อัลบั้ม "${al.title}" ถูกซ่อนจากแกลเลอรี`, decision === 'approved' ? `/gallery/album/${id}` : '/gallery/mine').catch(() => {});
  revalidatePath('/gallery'); revalidatePath('/gallery/review'); revalidatePath('/'); revalidatePath(`/gallery/album/${id}`);
}

/** Owner/admin: rename or re-describe an album. */
export async function updateAlbum(id: number, _: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  const [al] = await db.select().from(albums).where(eq(albums.id, id)).limit(1);
  if (!al || (al.userId !== me.id && me.role !== 'admin')) return { error: 'ไม่มีสิทธิ์' };
  const title = fstr(fd.get('title') ?? '').trim().slice(0, 80); if (!title) return { error: 'กรอกชื่ออัลบั้ม' };
  await db.update(albums).set({ title, description: fstr(fd.get('description') ?? '').trim().slice(0, 300) }).where(eq(albums.id, id));
  revalidatePath(`/gallery/album/${id}`); revalidatePath('/gallery');
  return { ok: 'บันทึกแล้ว' };
}

/** Owner/admin: use this photo as the album cover. */
export async function setAlbumCover(albumId: number, imageId: number) {
  const me = await currentUser(); if (!me) return;
  const [al] = await db.select().from(albums).where(eq(albums.id, albumId)).limit(1);
  if (!al || (al.userId !== me.id && me.role !== 'admin')) return;
  const [img] = await db.select({ id: images.id }).from(images).where(and(eq(images.id, imageId), eq(images.albumId, albumId))).limit(1);
  if (!img) return;
  await db.update(albums).set({ coverImageId: img.id }).where(eq(albums.id, albumId));
  revalidatePath(`/gallery/album/${albumId}`); revalidatePath('/gallery');
}

/** Owner/admin: delete an album together with all its photos (files included). */
export async function deleteAlbum(id: number) {
  const me = await currentUser(); if (!me) return;
  const [al] = await db.select().from(albums).where(eq(albums.id, id)).limit(1);
  if (!al || (al.userId !== me.id && me.role !== 'admin')) return;
  const imgs = await db.select().from(images).where(eq(images.albumId, id));
  await db.delete(images).where(eq(images.albumId, id));
  await db.delete(albums).where(eq(albums.id, id));
  for (const i of imgs) { await remove(i.key); await remove(i.thumbKey); }
  revalidatePath('/gallery'); revalidatePath('/gallery/mine'); revalidatePath('/');
  redirect('/gallery');
}
