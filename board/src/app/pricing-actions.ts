'use server';
import { revalidatePath } from 'next/cache';
import { and, eq, ne, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { fstr } from '@/lib/cleanq';
import { GROUPS } from '@/lib/pricing';
import { addonKey, setSetting, travelSchema } from '@/lib/site-settings';
import type { FormState } from './actions';

const admin = async () => (await currentUser())?.role === 'admin';
const refresh = () => { for (const p of ['/', '/pricing', '/booking', '/admin/pricing']) revalidatePath(p); };

/** Price and visibility of one bookable package. Existing bookings keep the price they were made at (bookings.total_price is a snapshot). */
export async function updatePackage(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await admin())) return { error: 'ไม่มีสิทธิ์' };
  const id = Number(fd.get('id')), price = Number(fstr(fd.get('price') ?? '').replace(/,/g, ''));
  if (!Number.isInteger(id) || id < 1) return { error: 'ไม่พบแพ็กเกจ' };
  if (!Number.isInteger(price) || price < 0 || price > 1_000_000) return { error: 'ราคาต้องเป็นจำนวนเต็ม 0 – 1,000,000 บาท' };
  const hit = await db.update(packages).set({ price, active: fd.get('active') === 'on' }).where(eq(packages.id, id)).returning({ id: packages.id });
  if (!hit.length) return { error: 'ไม่พบแพ็กเกจ' };
  refresh();
  return { ok: 'บันทึกแล้ว' };
}

export async function saveTravel(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await admin())) return { error: 'ไม่มีสิทธิ์' };
  const tiers: { km: number; price: number }[] = [];
  for (let i = 1; i <= 4; i++) {
    const km = fstr(fd.get(`km${i}`) ?? '').trim(), price = fstr(fd.get(`price${i}`) ?? '').replace(/,/g, '').trim();
    if (!km && !price) continue;
    if (!km || !price) return { error: `แถวที่ ${i}: กรอกทั้งระยะทางและราคา หรือเว้นว่างทั้งแถว` };
    tiers.push({ km: Number(km), price: Number(price) });
  }
  const parsed = travelSchema.safeParse({ tiers, note: fstr(fd.get('note') ?? '').trim() });
  if (!parsed.success) return { error: 'ตรวจสอบตัวเลข: ระยะทาง 1 – 5,000 กม. ราคา 0 – 100,000 บาท (อย่างน้อย 1 แถว) และหมายเหตุไม่เกิน 400 ตัวอักษร' };
  if (new Set(parsed.data.tiers.map((t) => t.km)).size !== parsed.data.tiers.length) return { error: 'ระยะทางซ้ำกัน' };
  await setSetting('travel', JSON.stringify(parsed.data));
  refresh();
  return { ok: 'บันทึกค่าเดินทางแล้ว' };
}

export async function saveAddons(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await admin())) return { error: 'ไม่มีสิทธิ์' };
  const out: Record<string, string> = {}; let i = 0;
  for (const g of GROUPS) for (const a of g.addons ?? []) {
    if (a.price === undefined) continue;
    const v = fstr(fd.get(`a${i++}`) ?? '').trim();
    if (v.length > 40) return { error: 'ราคาบริการเสริมยาวเกิน 40 ตัวอักษร' };
    if (v && v !== a.price) out[addonKey(g, a.text)] = v;     // store only real overrides; empty/same = code default
  }
  await setSetting('addons', JSON.stringify(out));
  refresh();
  return { ok: 'บันทึกราคาบริการเสริมแล้ว' };
}

/** Create or edit an admin-made package. These always belong to the "event" category. */
export async function saveCustomPackage(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await admin())) return { error: 'ไม่มีสิทธิ์' };
  const f = (k: string, n: number) => fstr(fd.get(k) ?? '').trim().slice(0, n);
  const id = Number(fd.get('id') || 0), name = f('name', 80), label = f('label', 60), timeText = f('timeText', 80), hoursText = f('hoursText', 80), blurb = f('blurb', 200);
  const bullets = fstr(fd.get('bullets') ?? '').split('\n').map((x) => x.trim().slice(0, 160)).filter(Boolean).slice(0, 12).join('\n');
  const price = Number(fstr(fd.get('price') ?? '').replace(/,/g, ''));
  if (!name) return { error: 'กรอกชื่อแพ็กเกจ' };
  if (!timeText) return { error: 'กรอกช่วงเวลา/รายละเอียดการทำงาน เช่น 09:00 – 17:00 น.' };
  if (!Number.isInteger(price) || price < 0 || price > 1_000_000) return { error: 'ราคาต้องเป็นจำนวนเต็ม 0 – 1,000,000 บาท' };
  if (GROUPS.some((g) => g.pkgs.some((x) => x.name === name))) return { error: 'ชื่อนี้ซ้ำกับแพ็กเกจหลักของร้าน' };
  const dup = await db.select({ id: packages.id }).from(packages).where(id ? and(eq(packages.name, name), ne(packages.id, id)) : eq(packages.name, name)).limit(1);
  if (dup.length) return { error: 'มีแพ็กเกจชื่อนี้อยู่แล้ว' };
  const values = { name, label, timeText, hoursText, blurb, bullets, price, active: fd.get('active') === 'on', description: `${label || name} · ${timeText}${blurb ? ` — ${blurb}` : ''}` };
  if (id) {
    const hit = await db.update(packages).set(values).where(and(eq(packages.id, id), eq(packages.custom, true))).returning({ id: packages.id });
    if (!hit.length) return { error: 'ไม่พบแพ็กเกจ (แก้ได้เฉพาะแพ็กเกจที่เพิ่มเอง)' };
  } else await db.insert(packages).values({ ...values, eventType: 'event', custom: true });
  refresh();
  return { ok: id ? 'บันทึกแล้ว' : 'เพิ่มแพ็กเกจแล้ว' };
}

/** Delete only a custom package nobody has booked; otherwise it should just be switched off. */
export async function deleteCustomPackage(fd: FormData): Promise<void> {
  if (!(await admin())) return;
  const id = Number(fd.get('id'));
  if (!Number.isInteger(id) || id < 1) return;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(eq(bookings.packageId, id));
  if (n > 0) { await db.update(packages).set({ active: false }).where(and(eq(packages.id, id), eq(packages.custom, true))); }
  else await db.delete(packages).where(and(eq(packages.id, id), eq(packages.custom, true)));
  refresh();
}
