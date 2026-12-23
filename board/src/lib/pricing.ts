/** Single source of truth for the public rate card. `npm run db:seed` syncs these into the bookable `packages` table. */
export type Pkg = { name: string; label: string; price: number; tag?: string; time: string; hours?: string; blurb: string; bullets?: string[]; badge?: string; featured?: boolean };
export type Group = {
  id: string; eventType: 'wedding' | 'ordination' | 'event'; title: string; subtitle: string; pkgs: Pkg[];
  includesTitle?: string; includes?: string[]; addons?: { text: string; price?: string }[]; terms?: string[];
};

export const GROUPS: Group[] = [
  {
    id: 'wedding-1', eventType: 'wedding', title: 'งานแต่ง · ช่างภาพ 1 คน', subtitle: 'Wedding Photography Package — เลือกตามช่วงเวลาของพิธี',
    pkgs: [
      { name: 'Wedding A · Essential', label: 'Essential', tag: 'A', price: 5000, time: '07:30 – 11:30 น.', hours: '4 ชั่วโมง', blurb: 'พิธีสำคัญและบรรยากาศภายในงาน' },
      { name: 'Wedding B · Classic', label: 'Classic', tag: 'B', price: 5500, time: '07:00 – 12:00 น.', hours: '5 ชั่วโมง', blurb: 'เริ่มตั้งแต่ขบวนแห่ขันหมาก จนถึงงานเลี้ยงเที่ยง' },
      { name: 'Wedding C · Signature', label: 'Signature', tag: 'C', price: 6000, time: '06:00 – 12:00 น.', hours: '6 ชั่วโมง', blurb: 'เริ่มตั้งแต่พิธีสงฆ์ จนถึงงานเลี้ยงเที่ยง', featured: true, badge: 'ยอดนิยม' },
      { name: 'Wedding D · Premium', label: 'Premium', tag: 'D', price: 7000, time: '06:00 – 13:30 น.', hours: '7 ชั่วโมง 30 นาที', blurb: 'ครอบคลุมพิธีการตั้งแต่พิธีสงฆ์ถึงงานเลี้ยงเที่ยง พร้อมเก็บบรรยากาศอย่างครบถ้วน' },
      { name: 'Wedding E · Full Wedding', label: 'Full Wedding', tag: 'E', price: 10900, time: '07:00–12:00 และ 17:00–21:00 น.', hours: 'รวม 9 ชั่วโมง', blurb: 'เก็บครบทั้งงาน ช่วงเช้า – เย็น' },
    ],
    includesTitle: 'สิ่งที่ได้รับในทุกแพ็กเกจ',
    includes: ['ถ่ายภาพไม่จำกัดจำนวน พร้อมแนะนำท่าทางให้สวยงาม', 'อุปกรณ์ระดับมืออาชีพ', 'มีไฟเสริมสำหรับถ่ายภาพ', 'ส่งภาพตัวอย่างภายใน 1–2 วัน', 'ส่งภาพทั้งหมดภายใน 7 วัน (หรือตามลำดับคิว)', 'ไฟล์ความละเอียดสูงผ่าน Google Photos', 'สำรองไฟล์ให้ 1 ปี'],
    addons: [{ text: 'QR Code รับรูปหน้างาน', price: '2,500 บาท' }, { text: 'เพิ่มช่างภาพ (ตลอดงาน)', price: '3,500 บาท' }],
  },
  {
    id: 'wedding-2', eventType: 'wedding', title: 'งานแต่ง · ทีมช่างภาพ 2 คน', subtitle: 'เหมาะกับงานใหญ่ ที่อยากได้มุมภาพครบทั้งเจ้าบ่าวเจ้าสาวและแขกในงาน',
    pkgs: [
      { name: 'Wedding Duo 1 · เช้า–เที่ยง', label: 'Package 1', price: 8000, time: '07:00 – 12:00 น.', hours: 'ช่วงเช้า – เที่ยง', blurb: 'ช่างภาพ 2 คน' },
      { name: 'Wedding Duo 2 · เช้า–บ่าย', label: 'Package 2', price: 10000, time: '07:00 – 14:00 น.', hours: 'ช่วงเช้า – บ่าย', blurb: 'ช่างภาพ 2 คน', featured: true, badge: 'คุ้มสุด' },
      { name: 'Wedding Duo 3 · บ่าย–เย็น', label: 'Package 3', price: 12000, time: '14:00 – 21:00 น.', hours: 'ช่วงบ่าย – เย็น', blurb: 'ช่างภาพ 2 คน + ผู้ช่วย 1 คน' },
      { name: 'Wedding Duo 4 · เช้า–เย็น', label: 'Package 4', price: 15000, time: '07:00–12:00 และ 17:00–21:00 น.', hours: 'ช่วงเช้า – เย็น', blurb: 'ช่างภาพ 2 คน + ผู้ช่วย 1 คน' },
    ],
    includesTitle: 'รายละเอียดงานถ่ายภาพ',
    includes: ['ถ่ายภาพไม่จำกัดจำนวน', 'ปรับสี ปรับโทนสีเนียน (ไม่รีทัช)', 'ส่งภาพตัวอย่างภายใน 3–5 วัน', 'ส่งไฟล์งานทั้งหมดภายใน 10–15 วัน', 'ส่งไฟล์ภาพ JPG ผ่าน Google Drive', 'สำรองไฟล์ภาพ 6 เดือน'],
    addons: [
      { text: 'บริการ QR Code สำหรับรับภาพหน้างาน', price: '2,900 บาท' }, { text: 'ถ่ายภาพเกินเวลา หรือ After Party', price: 'ชั่วโมงละ 1,000 บาท' },
      { text: 'รับไฟล์งานผ่านแฟลชไดรฟ์ (พร้อมจัดส่ง)', price: 'เพิ่ม 400 บาท' }, { text: 'ถ่ายภาพด้วยโดรน (แจ้งล่วงหน้า 30 วัน)' }, { text: 'มีไฟ LED ส่องสว่างสำหรับงานถ่ายภาพและวิดีโอ' },
    ],
    terms: ['ชำระเงินมัดจำเพื่อยืนยันการจองคิว', 'ชำระส่วนที่เหลือในวันถ่ายงาน', 'การเดินทางไปถ่ายงานในบางจังหวัดอาจมีค่าเดินทางเพิ่มเติม', 'ทีมช่างภาพเตรียมความพร้อมก่อนเริ่มงาน 1 ชั่วโมง'],
  },
  {
    id: 'wedding-video', eventType: 'wedding', title: 'งานแต่ง · วิดีโอ', subtitle: 'Wedding Videography Package — ช่างวิดีโอ 1 คน',
    pkgs: [
      { name: 'Wedding Video · เช้า–เที่ยง', label: 'งานเช้า – เที่ยง', price: 7500, time: '07:00 – 12:00 น.', blurb: 'ช่างวิดีโอ 1 คน' },
      { name: 'Wedding Video · เช้า–บ่าย', label: 'งานเช้า – บ่าย', price: 9500, time: '07:00 – 14:00 น.', blurb: 'ช่างวิดีโอ 1 คน' },
      { name: 'Wedding Video · บ่าย–เย็น', label: 'งานบ่าย – เย็น', price: 11500, time: '14:00 – 21:00 น.', blurb: 'ช่างวิดีโอ 1 คน' },
      { name: 'Wedding Video · เช้า–เย็น', label: 'งานเช้า – เย็น', price: 13000, time: '07:00–12:00 และ 17:00–21:00 น.', blurb: 'ช่างวิดีโอ 1 คน' },
    ],
    includesTitle: 'รายละเอียดงานวิดีโอ',
    includes: ['คลิปวิดีโอ 1 คลิป ความยาวไม่ต่ำกว่า 5 นาที หรือ 1 เพลง', 'คลิป Reels แนวตั้ง 1 คลิป', 'ส่งมอบงานภายใน 10–15 วัน', 'ตัดต่อประกอบเพลง พร้อมปรับโทนสีตามสไตล์เพจ', 'ลูกค้าสามารถเลือกเพลงประกอบได้', 'ส่งไฟล์วิดีโอที่ตัดต่อแล้วผ่าน Google Drive', 'สำรองไฟล์งาน 6 เดือน'],
  },
  {
    id: 'ordination', eventType: 'ordination', title: 'งานบวช', subtitle: 'เก็บทุกช่วงเวลาแห่งความมงคล ด้วยภาพคุณภาพจากมืออาชีพ',
    pkgs: [
      { name: 'งานบวช 1 วัน', label: 'แพ็กเกจ 1 วัน', tag: '01', price: 6000, time: 'ทำงาน 6–8 ชั่วโมง', hours: 'ตั้งแต่ช่วงเช้าถึงเสร็จพิธีเลี้ยงเพล/ฉลอง', blurb: 'เหมาะสำหรับงานกระชับ จบครบในวันเดียว',
        bullets: ['พิธีปลงผมนาค และขอขมาลาโทษ', 'ขบวนแห่นาค / แห่รอบโบสถ์', 'พิธีอุปสมบทภายในพระอุโบสถ', 'พิธีถวายภัตตาหารเพล / ถวายไทยธรรม และภาพถ่ายหมู่ร่วมกับพระใหม่และญาติ', 'ได้รับ: ไฟล์ภาพสีสวยงามปรับแต่งทุกรูป ส่งมอบผ่าน Cloud Storage ภายใน 2–3 สัปดาห์'] },
      { name: 'งานบวช 2 วัน', label: 'แพ็กเกจ 2 วัน', tag: '02', price: 11900, time: 'ถ่ายทั้ง 2 วัน', hours: 'วันเตรียมงาน + วันบวชจริง', blurb: 'เหมาะสำหรับงานบวชใหญ่ พิธีการครบถ้วน', featured: true,
        bullets: ['วันที่ 1 (วันเตรียมงาน/ทำขวัญ): พิธีปลงผม ทำขวัญนาค บรรยากาศอบอุ่นในครอบครัว', 'วันที่ 2 (วันบวชจริง): ขบวนแห่นาคสุดยิ่งใหญ่ พิธีในโบสถ์ เลี้ยงฉลองพระใหม่และครอบครัว', 'ได้รับ: ไฟล์ภาพความคมชัดสูงทั้ง 2 วัน คัดเลือกและปรับแต่งโทนสีอย่างพิถีพิถันทุกรูป'] },
    ],
    includesTitle: 'สิ่งที่มีให้เพิ่มเติมในทุกแพ็กเกจ',
    includes: ['ใช้อุปกรณ์ระดับมืออาชีพ — กล้องและเลนส์คุณภาพสูง พร้อมอุปกรณ์สำรองครบครัน', 'ส่งภาพไฮไลต์ — ตัวอย่างบางส่วนให้โพสต์ขอบคุณแขก ภายใน 1–2 วันหลังเสร็จงาน', 'บริการด้วยใจ ใส่ใจทุกรายละเอียด ทีมงานเป็นกันเอง ดูแลทุกขั้นตอน'],
    terms: ['มัดจำล็อกคิววันงาน 30% ของราคาแพ็กเกจ (ส่วนที่เหลือชำระให้เสร็จสิ้นภายในวันงานหลังเสร็จสิ้นภารกิจ)', 'ค่าเดินทาง: งานนอกพื้นที่บริการมีค่าเดินทางตามระยะทาง ดูอัตราได้ที่ส่วน "ค่าเดินทางนอกพื้นที่" ด้านล่าง', 'ส่งมอบงานผ่าน Google Drive ดาวน์โหลดได้ไม่จำกัดระยะเวลา'],
  },
];

/** Travel fee outside the service area. One source of truth for the pricing page and the LINE bot. */
export const TRAVEL = {
  title: 'ค่าเดินทางนอกพื้นที่',
  lead: 'ทีมงานพร้อมเดินทางไปถ่ายทุกที่ที่คุณต้องการ',
  tiers: [{ km: 100, price: 1000 }, { km: 200, price: 1500 }],
  note: 'งานต่างจังหวัดหรือไกลเกิน 200 กม. อาจมีค่าเดินทางและค่าที่พักเพิ่มเติม ประเมินตามระยะทางและเวลาจริง ทีมงานจะแจ้งยอดที่ชัดเจนก่อนยืนยันคิวทุกครั้ง',
};
export const travelLine = (tiers: { km: number; price: number }[] = TRAVEL.tiers) => tiers.map((t) => `ไม่เกิน ${t.km} กม. ฿${t.price.toLocaleString('en-US')}`).join(' · ');

export const ALL_PACKAGES = GROUPS.flatMap((g) => g.pkgs.map((p) => ({ name: p.name, eventType: g.eventType, price: p.price, description: `${p.label} · ${p.time} — ${p.blurb}` })));
/** Demo packages from the first seed; deactivated (never deleted, bookings may reference them) once the real rate card is synced. */
export const LEGACY_PACKAGE_NAMES = ['Wedding Standard', 'Wedding Premium', 'Ordination Half Day', 'Graduation Half Day', 'Portrait / Event'];
