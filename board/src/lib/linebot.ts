import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { baht } from './format';
import type { BotReply } from './line';
import { packagesFlex, queueFlex } from './lineflex';
import { monthAvailability } from './availability';
import { addMonths, todayTH } from './dates';
import { reviewStats } from './reviews';
import { travelLine } from './pricing';
import { getTravel } from './site-settings';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
const link = (p: string) => (SITE ? `${SITE}${p}` : p);
const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const BOOKING_ID = /SP-\d{8}-\d{6}/i;
const TYPE_TH: Record<string, string> = { wedding: 'งานแต่ง', ordination: 'งานบวช', graduation: 'งานรับปริญญา', event: 'งานอีเวนต์', other: 'งานอื่น ๆ' };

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

async function activePackages() {
  return db.select({ name: packages.name, price: packages.price, eventType: packages.eventType, description: packages.description }).from(packages)
    .where(eq(packages.active, true)).orderBy(asc(packages.price)).then((rows) => {
      const rank = (t: string) => { const i = ['wedding', 'ordination', 'graduation', 'event'].indexOf(t); return i < 0 ? 9 : i; };
      return rows.sort((a, b) => rank(a.eventType) - rank(b.eventType) || a.price - b.price);   // weddings first, cheapest first within a type
    });
}

export async function buildReply(raw: string): Promise<BotReply> {
  const text = raw.trim().slice(0, 500); const t = text.toLowerCase();
  const id = text.match(BOOKING_ID)?.[0]?.toUpperCase();
  if (id) {
    const [b] = await db.select({ status: bookings.status, date: bookings.eventDate, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId)).where(eq(bookings.id, id)).limit(1);
    // Only coarse info over LINE (no name/phone): the booking id alone must not expose personal data.
    return b ? `การจอง ${id}\nแพ็กเกจ: ${b.pkg}\nวันที่: ${b.date}\nสถานะ: ${STATUS_TH[b.status]}\nรายละเอียดเพิ่มเติมเช็กได้ที่ ${link('/booking/status')} (ใช้รหัสจองและเบอร์โทร)` : `ไม่พบรหัสจอง ${id} กรุณาตรวจสอบรหัสอีกครั้ง หรือรอแอดมินติดต่อกลับครับ`;
  }
  const kinds: [RegExp, string][] = [[/แต่ง|wedding/, 'wedding'], [/บวช|อุปสมบท/, 'ordination'], [/ปริญญา|เรียนจบ|graduat/, 'graduation'], [/อีเวนต์|อีเว้นท์|อีเว้น|event|สัมมนา|งานเลี้ยง/, 'event']];
  for (const [re, type] of kinds) if (re.test(t)) {
    const s = await priceSummary(type);
    return s ? `${TYPE_TH[type]}\n${s}\nดูรายละเอียดและจองคิว: ${link('/pricing')}` : `${TYPE_TH[type]}: ขอให้แอดมินส่งรายละเอียดให้นะครับ ระหว่างนี้ดูผลงานได้ที่ ${link('/gallery')}`;
  }
  if (/ราคา|ค่าบริการ|ค่าใช้จ่าย|เรท|แพ็กเกจ|แพคเกจ|package|price|โปร/.test(t)) {
    const s = await priceSummary(); const text = s ? `แพ็กเกจของเรา\n${s}\n🚗 ค่าเดินทางนอกพื้นที่: ${travelLine((await getTravel()).tiers)}\nดูรายละเอียดทั้งหมด: ${link('/pricing')}` : `ดูแพ็กเกจได้ที่ ${link('/pricing')}`;
    const flex = packagesFlex(await activePackages(), SITE, travelLine((await getTravel()).tiers));
    return flex ? { text, flex } : text;
  }
  if (/คิว|ว่าง|วันไหน|จอง/.test(t)) {
    const days = await nextAvailable(5);
    const list = days.length ? `วันว่างใกล้ ๆ นี้:\n${days.map((d) => `• ${thaiDate(d)}`).join('\n')}\n` : '';
    const text = `${list}ดูปฏิทินเต็มและจองคิว: ${link('/booking/calendar')}\nถ้าจองแล้ว ส่งรหัสจองมาเช็กสถานะได้เลยครับ`;
    const flex = queueFlex(days.map((d) => ({ iso: d, label: thaiDate(d) })), SITE);
    return flex ? { text, flex } : text;
  }
  if (/ผลงาน|portfolio|รูป/.test(t)) return `ดูผลงานได้ที่ ${link('/gallery')}`;
  if (/รีวิว|review|เสียงจากลูกค้า/.test(t)) {
    let n = 0, avg = 0; try { ({ count: n, avg } = await reviewStats()); } catch { /* best effort */ }
    return n > 0 ? `ลูกค้าให้คะแนนเฉลี่ย ${avg.toFixed(1)}/5 จาก ${n} รีวิว ⭐\nอ่านรีวิวทั้งหมด: ${link('/#reviews-h')}`
      : `ยังไม่มีรีวิวที่เผยแพร่ครับ 😊 ถ้าเคยใช้บริการแล้ว สามารถเขียนรีวิวได้ที่ ${link('/booking/mine')}\nดูผลงานของเรา: ${link('/gallery')}`;
  }
  if (/ที่ตั้ง|สาขา|แผนที่|ที่อยู่|เดินทาง|location|map/.test(t)) {
    const addr = (process.env.SHOP_ADDRESS || '').trim(), map = (process.env.SHOP_MAP_URL || '').trim();
    return addr || map ? `ที่ตั้ง ShutterPixs${addr ? `\n${addr}` : ''}${map.startsWith('https://') ? `\nแผนที่: ${map}` : ''}` : `ขอให้แอดมินส่งแผนที่และที่ตั้งให้นะครับ ระหว่างนี้ดูผลงานและแพ็กเกจได้ที่ ${link('/')}`;
  }
  if (/เว็บ|website|เว็บไซต์/.test(t)) return `เว็บไซต์ ShutterPixs: ${link('/')}\nจองออนไลน์: ${link('/booking')}`;
  return `ขอบคุณที่ติดต่อ ShutterPixs ครับ 📸 ได้รับข้อความแล้ว แอดมินจะตอบกลับโดยเร็ว\nระหว่างนี้พิมพ์ "ราคา" หรือ "คิว" เพื่อดูข้อมูลได้ทันที หรือจองออนไลน์: ${link('/booking')}`;
}

const thaiDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Next `n` bookable dates (not past, full or blocked), looking up to 3 months ahead. Best effort: [] on failure. */
async function nextAvailable(n: number): Promise<string[]> {
  try {
    const out: string[] = [];
    const start = todayTH().slice(0, 7);
    for (let i = 0; i < 3 && out.length < n; i++) {
      const m = await monthAvailability(addMonths(start, i));
      for (const d of m.values()) if (d.state === 'available' && out.length < n) out.push(d.date);
    }
    return out;
  } catch { return []; }
}
