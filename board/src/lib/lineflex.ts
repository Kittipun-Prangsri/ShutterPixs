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
