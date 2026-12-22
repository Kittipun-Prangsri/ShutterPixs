// Plain module (no server-only): used by both the server page and client components.

export type Task = { id: string; offset: number; text: string; href?: string; hrefLabel?: string };

/** offset = days before the wedding. Ordered earliest → latest. */
export const CHECKLIST: Task[] = [
  { id: 'budget', offset: 365, text: 'ตั้งงบประมาณรวม และคุยเรื่องการเงินกับครอบครัวทั้งสองฝ่าย' },
  { id: 'date', offset: 360, text: 'เลือกวันงาน/ฤกษ์ และประมาณจำนวนแขก' },
  { id: 'venue', offset: 330, text: 'เลือกและจองสถานที่จัดงาน / โรงแรม' },
  { id: 'photographer', offset: 300, text: 'จองช่างภาพ-วิดีโอ (เช็กคิวว่างก่อนตัดสินใจ)', href: '/booking/calendar', hrefLabel: 'ดูปฏิทินคิวว่าง' },
  { id: 'organizer', offset: 270, text: 'หาออแกไนซ์ / พิธีกร และเปรียบเทียบผลงาน', href: '/organizers?type=wedding', hrefLabel: 'ดูออแกไนซ์' },
  { id: 'attire', offset: 240, text: 'เลือกชุดเจ้าสาว-เจ้าบ่าว และจองช่างแต่งหน้า-ทำผม' },
  { id: 'prewedding', offset: 180, text: 'วางแผนถ่ายพรีเวดดิ้ง (ใช้ในการ์ดเชิญและงานเลี้ยง)' },
  { id: 'menu', offset: 150, text: 'เลือกเมนูอาหารและชิมอาหาร' },
  { id: 'card-design', offset: 120, text: 'ออกแบบการ์ดเชิญและเตรียมรายชื่อแขก', href: '#invitation', hrefLabel: 'คู่มือการ์ดเชิญ' },
  { id: 'card-print', offset: 90, text: 'สั่งพิมพ์การ์ดเชิญ (ควรสั่งก่อนวันส่ง 6–8 สัปดาห์)' },
  { id: 'decor', offset: 75, text: 'จองดอกไม้ ตกแต่งสถานที่ ดนตรี และพิธีกร' },
  { id: 'send-cards', offset: 60, text: 'ส่งการ์ดเชิญ (หรือส่งลิงก์การ์ดออนไลน์ผ่าน LINE)' },
  { id: 'favors', offset: 45, text: 'เตรียมของชำร่วยและผังโต๊ะแขก' },
  { id: 'monks', offset: 45, text: 'เตรียมพิธีสงฆ์ / พิธีตามธรรมเนียม (ถ้ามี) และฤกษ์เวลา' },
  { id: 'fitting', offset: 30, text: 'ลองชุดรอบสุดท้าย และลองแต่งหน้า' },
  { id: 'rsvp', offset: 21, text: 'ยืนยันรายชื่อแขกที่ตอบรับ และจัดผังที่นั่งให้เสร็จ' },
  { id: 'timeline', offset: 14, text: 'ส่งไทม์ไลน์งานให้ทุกทีม (ช่างภาพ ออแกไนซ์ สถานที่ พิธีกร)' },
  { id: 'payment', offset: 7, text: 'เตรียมเงินส่วนที่เหลือและซองสำหรับทีมงาน' },
  { id: 'rehearsal', offset: 3, text: 'ซ้อมพิธี และเตรียมของใช้วันงาน' },
  { id: 'rest', offset: 1, text: 'เช็กรายการครั้งสุดท้าย และพักผ่อนให้เต็มที่' },
  { id: 'day', offset: 0, text: 'วันงาน 🎉' },
];

export const BUDGET_CATS = [
  ['venue', 'สถานที่'], ['food', 'อาหารและเครื่องดื่ม'], ['photo', 'ช่างภาพ / วิดีโอ'], ['attire', 'ชุด แต่งหน้า ทำผม'],
  ['cards', 'การ์ดเชิญ'], ['decor', 'ดอกไม้ / ตกแต่ง'], ['music', 'ดนตรี / พิธีกร'], ['favors', 'ของชำร่วย'], ['other', 'อื่น ๆ'],
] as const;

// ───── date helpers (string-based, timezone-safe) ─────
export const addDays = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86_400_000);
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime()) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const thaiDate = (s: string, withWeekday = false) => new Date(`${s}T00:00:00Z`).toLocaleDateString('th-TH', { weekday: withWeekday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shortDate = (s: string) => new Date(`${s}T00:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });

// ───── persisted plan ─────
export type Plan = {
  date: string;
  done: Record<string, boolean>;
  custom: { id: string; text: string; due: string; done: boolean }[];
  budgetTotal: string;
  budget: Record<string, { planned: string; actual: string }>;
};
export const EMPTY_PLAN: Plan = { date: '', done: {}, custom: [], budgetTotal: '', budget: {} };

/** Defensive parse: localStorage is user-editable, never trust its shape. */
export function parsePlan(raw: string | null): Plan {
  if (!raw) return EMPTY_PLAN;
  try {
    const p = JSON.parse(raw) as Partial<Plan>;
    const num = (v: unknown) => (typeof v === 'string' && /^\d{0,10}$/.test(v) ? v : '');
    const done: Record<string, boolean> = {};
    for (const t of CHECKLIST) if (p.done && p.done[t.id] === true) done[t.id] = true;
    const budget: Record<string, { planned: string; actual: string }> = {};
    for (const [k] of BUDGET_CATS) { const b = p.budget?.[k]; if (b) budget[k] = { planned: num(b.planned), actual: num(b.actual) }; }
    const custom = Array.isArray(p.custom) ? p.custom.filter((c) => c && typeof c.text === 'string').slice(0, 100)
      .map((c) => ({ id: String(c.id).slice(0, 40), text: c.text.slice(0, 200), due: isDate(c.due) ? c.due : '', done: c.done === true })) : [];
    return { date: isDate(p.date) ? p.date : '', done, custom, budgetTotal: num(p.budgetTotal), budget };
  } catch { return EMPTY_PLAN; }
}
