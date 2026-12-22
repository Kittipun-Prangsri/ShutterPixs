'use server';
import { fstr, formObj } from '@/lib/cleanq';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { images, imageReports } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { rateLimit, clientIp } from '@/lib/rate';
import { notify, notifyAdmins } from '@/lib/notify';
import { remove } from '@/lib/storage';
import { REPORT_REASONS } from '@/lib/reports';
import type { FormState } from './actions';

/** Anyone may report (people in a photo may have no account). Only an admin can remove an image. */
export async function reportImage(_: FormState, fd: FormData): Promise<FormState> {
  const imageId = Number(fd.get('imageId'));
  const reason = fstr(fd.get('reason') ?? '');
  if (!Number.isInteger(imageId) || !(reason in REPORT_REASONS)) return { error: 'ข้อมูลไม่ครบถ้วน' };
  const ip = await clientIp();
  if (!rateLimit(`report:${ip}`, 10, 60 * 60_000) || !rateLimit(`report:${ip}:${imageId}`, 1, 60 * 60_000)) return { error: 'ส่งรายงานถี่เกินไป หรือคุณเพิ่งรายงานรูปนี้ไปแล้ว' };
  const [img] = await db.select().from(images).where(eq(images.id, imageId)).limit(1);
  if (!img) return { error: 'ไม่พบรูปภาพ' };
  const me = await currentUser();
  await db.insert(imageReports).values({
    imageId, imageThumbKey: img.thumbKey, reporterUserId: me?.id ?? null, reason,
    detail: fstr(fd.get('detail') ?? '').trim().slice(0, 1000), contact: fstr(fd.get('contact') ?? '').trim().slice(0, 100),
  });
  await notifyAdmins('report', `มีรายงานรูปภาพใหม่: ${REPORT_REASONS[reason as keyof typeof REPORT_REASONS]}`, '/admin/reports');
  return { ok: 'ได้รับรายงานแล้ว ผู้ดูแลจะตรวจสอบโดยเร็ว ขอบคุณที่แจ้งให้ทราบ' };
}

export async function resolveReport(fd: FormData) {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  const id = Number(fd.get('id')); const decision = fstr(fd.get('decision'));
  if (!Number.isInteger(id) || !['removed', 'dismissed'].includes(decision)) return;
  const [rep] = await db.select().from(imageReports).where(eq(imageReports.id, id)).limit(1);
  if (!rep || rep.status !== 'open') return;
  if (decision === 'removed' && rep.imageId) {
    const [img] = await db.select().from(images).where(eq(images.id, rep.imageId)).limit(1);
    if (img) {
      await db.delete(images).where(eq(images.id, img.id)); // report keeps its row (imageId -> null) via ON DELETE SET NULL
      await remove(img.key); await remove(img.thumbKey);
      await notify(img.userId, 'image-removed', 'รูปของคุณถูกลบหลังมีการแจ้งรายงานและผู้ดูแลตรวจสอบแล้ว', '/gallery');
    }
  }
  await db.update(imageReports).set({ status: decision as 'removed' | 'dismissed', resolvedAt: new Date() }).where(eq(imageReports.id, id));
  revalidatePath('/admin/reports'); revalidatePath('/gallery'); revalidatePath('/admin');
}
