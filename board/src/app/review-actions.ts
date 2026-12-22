'use server';
import { fstr, formObj } from '@/lib/cleanq';
import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, reviews } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate';
import { notifyAdmins } from '@/lib/notify';
import type { FormState } from './actions';

/** A customer reviews THEIR OWN completed booking, once. It stays hidden until an admin approves it. */
export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  if (!rateLimit(`review:${me.id}`, 5, 60 * 60_000)) return { error: 'ส่งรีวิวถี่เกินไป ลองใหม่ภายหลัง' };
  const bookingId = fstr(fd.get('bookingId') ?? '').slice(0, 30);
  const rating = Number(fd.get('rating'));
  const comment = fstr(fd.get('comment') ?? '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'เลือกคะแนน 1-5 ดาว' };
  if (comment.length < 10) return { error: 'เขียนรีวิวอย่างน้อย 10 ตัวอักษร' };
  if (comment.length > 600) return { error: 'รีวิวยาวได้ไม่เกิน 600 ตัวอักษร' };
  const [b] = await db.select({ id: bookings.id, status: bookings.status }).from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.userId, me.id))).limit(1);
  if (!b) return { error: 'ไม่พบการจองของคุณ' };
  if (b.status !== 'completed') return { error: 'รีวิวได้หลังงานเสร็จสิ้นแล้วเท่านั้น' };
  const r = await db.insert(reviews).values({ bookingId, userId: me.id, rating, comment }).onConflictDoNothing().returning({ id: reviews.id });
  if (!r.length) return { error: 'คุณรีวิวงานนี้ไปแล้ว' };
  await notifyAdmins('review-new', `รีวิวใหม่ ${rating} ดาว จาก ${me.displayName} รอการอนุมัติ`, '/admin/reviews').catch(() => {});
  revalidatePath('/booking/mine'); revalidatePath('/admin/reviews'); revalidatePath('/admin');
  return { ok: 'ขอบคุณสำหรับรีวิว! จะแสดงบนเว็บหลังแอดมินตรวจสอบ' };
}

export async function moderateReview(fd: FormData) {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  const id = Number(fd.get('id')); const decision = fstr(fd.get('decision') ?? '');
  if (!Number.isInteger(id) || !['approved', 'hidden'].includes(decision)) return;
  await db.update(reviews).set({ status: decision }).where(eq(reviews.id, id));
  revalidatePath('/admin/reviews'); revalidatePath('/admin'); revalidatePath('/'); revalidatePath('/pricing');
}
