'use server';
import { fstr, formObj } from '@/lib/cleanq';
import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { organizers } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { rateLimit, clientIp } from '@/lib/rate';
import { notify, notifyAdmins } from '@/lib/notify';
import { ORG_EVENT_KEYS, myOrganizer } from '@/lib/organizers';
import type { FormState } from './actions';

const clean = (fd: FormData, k: string, max: number) => fstr(fd.get(k) ?? '').trim().slice(0, max);
/** https only — blocks javascript:/data: URLs that could be rendered as links later. */
const httpsUrl = (v: string) => v === '' || /^https:\/\/[^\s<>"']+$/i.test(v);
const price = (fd: FormData, k: string): number | null | 'bad' => {
  const v = clean(fd, k, 12); if (v === '') return null;
  const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 10_000_000 ? n : 'bad';
};

export async function saveOrganizer(_: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser(); if (!me) return { error: 'กรุณาเข้าสู่ระบบก่อน' };
  if (!rateLimit(`org:${me.id}`, 10, 60 * 60_000)) return { error: 'บันทึกถี่เกินไป ลองใหม่ภายหลัง' };

  const name = clean(fd, 'name', 80);
  if (name.length < 2) return { error: 'กรอกชื่อออแกไนซ์/ทีมงาน' };
  const eventTypes = fd.getAll('eventTypes').map(String).filter((t) => ORG_EVENT_KEYS.includes(t));
  if (!eventTypes.length) return { error: 'เลือกประเภทงานอย่างน้อย 1 อย่าง' };
  const priceMin = price(fd, 'priceMin'), priceMax = price(fd, 'priceMax');
  if (priceMin === 'bad' || priceMax === 'bad') return { error: 'ช่วงราคาต้องเป็นตัวเลขจำนวนเต็ม' };
  if (priceMin !== null && priceMax !== null && priceMin > priceMax) return { error: 'ราคาเริ่มต้นต้องไม่มากกว่าราคาสูงสุด' };
  const lineUrl = clean(fd, 'lineUrl', 300), facebookUrl = clean(fd, 'facebookUrl', 300), instagramUrl = clean(fd, 'instagramUrl', 300);
  if (![lineUrl, facebookUrl, instagramUrl].every(httpsUrl)) return { error: 'ลิงก์ต้องขึ้นต้นด้วย https://' };
  const phone = clean(fd, 'phone', 20);
  if (phone && !/^[0-9+\-\s]{9,20}$/.test(phone)) return { error: 'เบอร์โทรไม่ถูกต้อง' };
  if (!lineUrl && !phone && !facebookUrl && !instagramUrl) return { error: 'ใส่ช่องทางติดต่ออย่างน้อย 1 ช่องทาง' };
  if (fd.get('rights') !== 'on') return { error: 'ต้องยืนยันว่าคุณมีสิทธิ์เผยแพร่ภาพผลงานที่อัปโหลด' };

  const values = { name, bio: clean(fd, 'bio', 2000), province: clean(fd, 'province', 40), eventTypes, priceMin, priceMax, lineUrl, phone, facebookUrl, instagramUrl, updatedAt: new Date() };
  const existing = await myOrganizer(me.id);
  if (existing) {
    // Any edit sends the profile back to the review queue so approved content can't be swapped afterwards.
    await db.update(organizers).set({ ...values, status: 'pending', rejectReason: '', rightsConfirmedAt: new Date() }).where(eq(organizers.id, existing.id));
  } else {
    if (!rateLimit(`orgnew:${await clientIp()}`, 3, 24 * 60 * 60_000)) return { error: 'สร้างโปรไฟล์ใหม่ได้จำกัดต่อวัน ลองใหม่ภายหลัง' };
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'organizer';
    await db.insert(organizers).values({ ...values, ownerId: me.id, slug: `${base}-${randomBytes(3).toString('hex')}`, rightsConfirmedAt: new Date() });
  }
  await notifyAdmins('org-pending', `มีโปรไฟล์ออแกไนซ์รอตรวจสอบ: ${name}`, '/organizers/admin');
  revalidatePath('/organizers');
  return { ok: 'บันทึกแล้ว — รอผู้ดูแลตรวจสอบก่อนแสดงต่อสาธารณะ' };
}

export async function reviewOrganizer(fd: FormData) {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  const id = Number(fd.get('id')); const decision = fstr(fd.get('decision'));
  if (!Number.isInteger(id) || !['approved', 'rejected', 'pending'].includes(decision)) return;
  const reason = clean(fd, 'reason', 300);
  const [org] = await db.update(organizers).set({ status: decision as 'approved' | 'rejected' | 'pending', rejectReason: decision === 'rejected' ? reason : '' }).where(eq(organizers.id, id)).returning();
  if (org && decision === 'approved') await notify(org.ownerId, 'org-approved', `โปรไฟล์ "${org.name}" ได้รับอนุมัติแล้ว และแสดงต่อสาธารณะ`, `/organizers/${org.slug}`);
  if (org && decision === 'rejected') await notify(org.ownerId, 'org-rejected', `โปรไฟล์ "${org.name}" ไม่ผ่านการอนุมัติ${reason ? `: ${reason}` : ''}`, '/organizers/me');
  revalidatePath('/organizers'); revalidatePath('/organizers/admin'); revalidatePath('/gallery');
}

export async function toggleFeatured(id: number) {
  const me = await currentUser(); if (me?.role !== 'admin') return;
  const [o] = await db.select().from(organizers).where(eq(organizers.id, id)).limit(1); if (!o) return;
  await db.update(organizers).set({ featured: !o.featured }).where(eq(organizers.id, id));
  revalidatePath('/organizers'); revalidatePath('/organizers/admin');
}
