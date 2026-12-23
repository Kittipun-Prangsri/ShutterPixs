/** LINE Flex Message builders (pure functions, no I/O). Return null when the site URL is not https (LINE rejects other links). */
export type Flex = Record<string, unknown>;
const BRAND = '#1d4a52', ACCENT = '#7a5a3a', MUTED = '#6a6459';
const TYPE_LABEL: Record<string, string> = { wedding: '💍 งานแต่ง', ordination: '🙏 งานบวช', graduation: '🎓 รับปริญญา', event: '🎉 อีเวนต์', other: '📷 งานอื่น ๆ' };
const baht = (n: number) => `฿${n.toLocaleString('en-US')}`;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const base = (site: string) => { const s = site.replace(/\/$/, ''); return s.startsWith('https://') ? s : null; };
const uri = (label: string, href: string, primary = false): Flex => ({ type: 'button', style: primary ? 'primary' : 'secondary', height: 'sm', color: primary ? BRAND : undefined, action: { type: 'uri', label: cut(label, 20), uri: cut(href, 1000) } });

export type PkgRow = { name: string; price: number; eventType: string; description: string };

/** Carousel of package cards, each with a "book this package" button; last card links to the full price list. */
export function packagesFlex(rows: PkgRow[], site: string, travel?: string): Flex | null {
  const b = base(site); if (!b || !rows.length) return null;
  const cards: Flex[] = rows.slice(0, 9).map((p) => ({
    type: 'bubble', size: 'kilo',
    body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: [
      { type: 'text', text: TYPE_LABEL[p.eventType] ?? p.eventType, size: 'xs', color: ACCENT, weight: 'bold' },
      { type: 'text', text: cut(p.name, 60), weight: 'bold', size: 'lg', wrap: true },
      { type: 'text', text: baht(p.price), size: 'xxl', weight: 'bold', color: BRAND },
      { type: 'text', text: cut(p.description, 140), size: 'sm', color: MUTED, wrap: true, maxLines: 5 },
    ] },
    footer: { type: 'box', layout: 'vertical', contents: [uri('จองคิวแพ็กเกจนี้', `${b}/booking?pkg=${encodeURIComponent(p.name)}#form`, true)] },
  }));
  cards.push({ type: 'bubble', size: 'kilo', body: { type: 'box', layout: 'vertical', justifyContent: 'center', spacing: 'md', contents: [
    { type: 'text', text: 'ดูแพ็กเกจทั้งหมด', weight: 'bold', size: 'lg', align: 'center' },
    { type: 'text', text: 'รายละเอียดครบ พร้อมตัวอย่างงาน', size: 'sm', color: MUTED, align: 'center', wrap: true },
    ...(travel ? [{ type: 'text', text: `🚗 ค่าเดินทางนอกพื้นที่\n${travel}`, size: 'xs', color: ACCENT, align: 'center', wrap: true }] : []),
    uri('เปิดหน้าราคา', `${b}/pricing`), uri('ดูผลงาน', `${b}/gallery`),
  ] } });
  return { type: 'carousel', contents: cards };
}

/** One card listing the next free dates; tapping a date opens the booking form with that date filled in. */
export function queueFlex(dates: { iso: string; label: string }[], site: string): Flex | null {
  const b = base(site); if (!b || !dates.length) return null;
  return {
    type: 'bubble', size: 'kilo',
    header: { type: 'box', layout: 'vertical', backgroundColor: BRAND, paddingAll: 'lg', contents: [
      { type: 'text', text: '📅 วันว่างใกล้ ๆ นี้', color: '#ffffff', weight: 'bold', size: 'lg' },
      { type: 'text', text: 'แตะวันที่เพื่อจองได้เลย', color: '#d8e6e8', size: 'xs' },
    ] },
    body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: dates.slice(0, 5).map((d) => uri(d.label, `${b}/booking?date=${d.iso}#form`)) },
    footer: { type: 'box', layout: 'vertical', spacing: 'sm', contents: [
      uri('ดูปฏิทินเต็ม', `${b}/booking/calendar`, true),
      { type: 'text', text: 'จองแล้ว ส่งรหัสจองมาเช็กสถานะได้', size: 'xs', color: MUTED, align: 'center', wrap: true },
    ] },
  };
}

// ---- Studio-owner alerts (push to LINE_ADMIN_USER_ID) ----
const thDate = (iso: string) => { const d = new Date(`${iso}T00:00:00Z`); return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
const row = (k: string, v: string, bold = false): Flex => ({ type: 'box', layout: 'baseline', spacing: 'sm', contents: [
  { type: 'text', text: k, size: 'sm', color: MUTED, flex: 2 }, { type: 'text', text: cut(v || '–', 120), size: 'sm', wrap: true, flex: 5, weight: bold ? 'bold' : 'regular' }] });
const tel = (phone: string) => { const d = phone.replace(/[^\d+]/g, ''); return d.length >= 8 ? uri('📞 โทรหาลูกค้า', `tel:${d}`) : null; };
const alertCard = (emoji: string, title: string, sub: string, hero: Flex[], rows: Flex[], footer: Flex[]): Flex => ({
  type: 'bubble', size: 'mega',
  header: { type: 'box', layout: 'vertical', backgroundColor: BRAND, paddingAll: 'lg', spacing: 'xs', contents: [
    { type: 'text', text: `${emoji} ${title}`, color: '#ffffff', weight: 'bold', size: 'lg' }, { type: 'text', text: sub, color: '#d8e6e8', size: 'xs' }] },
  body: { type: 'box', layout: 'vertical', spacing: 'md', contents: [...hero, { type: 'separator' }, { type: 'box', layout: 'vertical', spacing: 'sm', contents: rows }] },
  footer: { type: 'box', layout: 'vertical', spacing: 'sm', contents: footer },
});

export type NewBooking = { id: string; pkg: string; price: number; deposit: number; date: string; name: string; phone: string; lineId?: string | null; details?: string };
export function newBookingFlex(b: NewBooking, site: string): Flex | null {
  const base_ = base(site); if (!base_) return null;
  const call = tel(b.phone);
  return alertCard('📸', 'คำขอจองใหม่', b.id,
    [{ type: 'text', text: cut(b.pkg, 60), weight: 'bold', size: 'md', wrap: true, color: BRAND },
      { type: 'box', layout: 'horizontal', contents: [
        { type: 'text', text: baht(b.price), weight: 'bold', size: 'xl', color: ACCENT, flex: 3 },
        { type: 'text', text: `มัดจำ ${baht(b.deposit)}`, size: 'xs', color: MUTED, align: 'end', gravity: 'bottom', flex: 3 }] }],
    [row('วันงาน', thDate(b.date), true), row('ลูกค้า', b.name), row('โทร', b.phone), ...(b.lineId ? [row('LINE', b.lineId)] : []), ...(b.details ? [row('รายละเอียด', cut(b.details, 160))] : [])],
    [uri('เปิดดูและยืนยันการจอง', `${base_}/booking/admin#${b.id}`, true), ...(call ? [call] : [])]);
}

export type SlipAlert = { id: string; kind: 'deposit' | 'balance'; amount: number; method: 'promptpay' | 'bank'; name: string; phone: string; date: string; pkg?: string };
export function slipFlex(s: SlipAlert, site: string): Flex | null {
  const base_ = base(site); if (!base_) return null;
  const call = tel(s.phone), kindTh = s.kind === 'deposit' ? 'มัดจำ' : 'ส่วนที่เหลือ';
  return alertCard('💰', `แจ้งโอน${kindTh}`, s.id,
    [{ type: 'text', text: baht(s.amount), weight: 'bold', size: '3xl', color: ACCENT }, { type: 'text', text: s.method === 'promptpay' ? 'โอนผ่านพร้อมเพย์ · รอตรวจสลิป' : 'โอนเข้าบัญชี · รอตรวจสลิป', size: 'xs', color: MUTED }],
    [...(s.pkg ? [row('แพ็กเกจ', s.pkg)] : []), row('วันงาน', thDate(s.date), true), row('ลูกค้า', s.name), row('โทร', s.phone)],
    [uri('ตรวจสลิปและยืนยัน', `${base_}/booking/admin#${s.id}`, true), ...(call ? [call] : [])]);
}
