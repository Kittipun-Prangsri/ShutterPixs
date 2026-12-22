import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { baht } from './format';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
const link = (p: string) => (SITE ? `${SITE}${p}` : p);
const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const BOOKING_ID = /SP-\d{8}-\d{6}/i;
const TYPE_TH: Record<string, string> = { wedding: 'งานแต่ง', ordination: 'งานบวช', graduation: 'งานรับปริญญา', other: 'งานอื่น ๆ' };

export const WELCOME = `สวัสดีครับ ยินดีต้อนรับสู่ ShutterPixs 📸\nพิมพ์ "ราคา" เพื่อดูแพ็กเกจ, "คิว" เพื่อดูวันว่าง หรือส่งรหัสจอง (SP-xxxxxxxx-xxxxxx) เพื่อเช็กสถานะ\nจองออนไลน์: ${link('/booking')}`;

/** Prices always come from the live packages table (no hardcoded rates). */
async function priceSummary(type?: string) {
  const rows = await db.select({ name: packages.name, price: packages.price, eventType: packages.eventType }).from(packages)
    .where(type ? and(eq(packages.active, true), eq(packages.eventType, type)) : eq(packages.active, true));
  if (!rows.length) return null;
  const by = new Map<string, number[]>();
  for (const r of rows) by.set(r.eventType, [...(by.get(r.eventType) ?? []), r.price]);
  return [...by.entries()].map(([t, ps]) => `• ${TYPE_TH[t] ?? t}: เริ่มต้น ${baht(Math.min(...ps))} (${ps.length} แพ็กเกจ)`).join('\n');
}

export async function buildReply(raw: string): Promise<string> {
  const text = raw.trim().slice(0, 500); const t = text.toLowerCase();
  const id = text.match(BOOKING_ID)?.[0]?.toUpperCase();
  if (id) {
    const [b] = await db.select({ status: bookings.status, date: bookings.eventDate, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId)).where(eq(bookings.id, id)).limit(1);
    // Only coarse info over LINE (no name/phone): the booking id alone must not expose personal data.
    return b ? `การจอง ${id}\nแพ็กเกจ: ${b.pkg}\nวันที่: ${b.date}\nสถานะ: ${STATUS_TH[b.status]}\nรายละเอียดเพิ่มเติมเช็กได้ที่ ${link('/booking/status')} (ใช้รหัสจองและเบอร์โทร)` : `ไม่พบรหัสจอง ${id} กรุณาตรวจสอบรหัสอีกครั้ง หรือรอแอดมินติดต่อกลับครับ`;
  }
  const kinds: [RegExp, string][] = [[/แต่ง|wedding/, 'wedding'], [/บวช|อุปสมบท/, 'ordination'], [/ปริญญา|เรียนจบ|graduat/, 'graduation']];
  for (const [re, type] of kinds) if (re.test(t)) {
    const s = await priceSummary(type);
    return s ? `${TYPE_TH[type]}\n${s}\nดูรายละเอียดและจองคิว: ${link('/pricing')}` : `${TYPE_TH[type]}: ขอให้แอดมินส่งรายละเอียดให้นะครับ ระหว่างนี้ดูผลงานได้ที่ ${link('/gallery')}`;
  }
  if (/ราคา|แพ็กเกจ|แพคเกจ|package|โปร/.test(t)) {
    const s = await priceSummary(); return s ? `แพ็กเกจของเรา\n${s}\nดูรายละเอียดทั้งหมด: ${link('/pricing')}` : `ดูแพ็กเกจได้ที่ ${link('/pricing')}`;
  }
  if (/คิว|ว่าง|วันไหน|จอง/.test(t)) return `ดูวันว่างและจองคิวได้ที่ ${link('/booking/calendar')}\nถ้าจองแล้ว ส่งรหัสจองมาเช็กสถานะได้เลยครับ`;
  if (/ผลงาน|portfolio|รูป/.test(t)) return `ดูผลงานได้ที่ ${link('/gallery')}`;
  return `ขอบคุณที่ติดต่อ ShutterPixs ครับ 📸 ได้รับข้อความแล้ว แอดมินจะตอบกลับโดยเร็ว\nระหว่างนี้พิมพ์ "ราคา" หรือ "คิว" เพื่อดูข้อมูลได้ทันที หรือจองออนไลน์: ${link('/booking')}`;
}
