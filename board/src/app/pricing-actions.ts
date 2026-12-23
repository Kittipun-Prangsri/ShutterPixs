'use server';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { packages } from '@/db/schema';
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
