try { process.loadEnvFile('.env.local'); } catch {}
import { sql } from 'drizzle-orm';
import { getDb } from '../src/db';
import { categories, packages } from '../src/db/schema';

async function main() {
  const { db } = getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(categories);
  if (n === 0) {
    await db.insert(categories).values([
      { slug: 'showcase', name: 'โชว์ผลงาน', emoji: '🖼️', color: '#1d4a52', description: 'แบ่งปันภาพถ่ายและเบื้องหลัง', position: 1 },
      { slug: 'gear', name: 'อุปกรณ์ & รีวิว', emoji: '📷', color: '#6b8f94', description: 'กล้อง เลนส์ ไฟ และอุปกรณ์เสริม', position: 2 },
      { slug: 'technique', name: 'เทคนิค & ถามตอบ', emoji: '💡', color: '#b8944d', description: 'แสง องค์ประกอบ รีทัช', position: 3 },
      { slug: 'jobs', name: 'หางาน & จ้างช่างภาพ', emoji: '🤝', color: '#5f7d4f', description: 'ประกาศรับงานและหาช่างภาพ', position: 4 },
      { slug: 'lounge', name: 'ชุมชนทั่วไป', emoji: '☕', color: '#a9674f', description: 'พูดคุยเรื่องทั่วไป', position: 5 },
    ]);
    console.log('seeded categories');
  }
  const [{ p }] = await db.select({ p: sql<number>`count(*)::int` }).from(packages);
  if (p === 0) {
    await db.insert(packages).values([
      { name: 'Wedding Standard', eventType: 'wedding', price: 15000, description: 'ช่างภาพ 2 คน ครึ่งวัน พร้อมรีทัชไฟล์ภาพทั้งหมด' },
      { name: 'Wedding Premium', eventType: 'wedding', price: 29900, description: 'ทีมงาน 3 คน เต็มวัน อัลบั้มพรีเมียม ส่งงานด่วน' },
      { name: 'Ordination Half Day', eventType: 'ordination', price: 4900, description: 'ช่างภาพ 1 คน ครอบคลุมพิธีสำคัญ' },
      { name: 'Graduation Half Day', eventType: 'graduation', price: 3500, description: 'ถ่ายเดี่ยวและกลุ่มเพื่อน ส่งภาพภายใน 7 วัน' },
      { name: 'Portrait / Event', eventType: 'other', price: 4900, description: 'ภาพโปรไฟล์ อีเวนต์ สินค้า และแฟชั่น' },
    ]);
    console.log('seeded packages');
  }
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
