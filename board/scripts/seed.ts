try { process.loadEnvFile('.env.local'); } catch {}
import { eq, inArray, sql } from 'drizzle-orm';
import { getDb } from '../src/db';
import { categories, packages } from '../src/db/schema';
import { ALL_PACKAGES, LEGACY_PACKAGE_NAMES } from '../src/lib/pricing';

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
  // Rate card → bookable packages (idempotent: insert if missing, refresh type/description, retire the old demo packages).
  // Price and active are NEVER overwritten for existing packages: the admin edits them at /admin/pricing.
  let added = 0, updated = 0;
  for (const pkg of ALL_PACKAGES) {
    const hit = await db.update(packages).set({ eventType: pkg.eventType, description: pkg.description }).where(eq(packages.name, pkg.name)).returning({ id: packages.id });
    if (hit.length) updated++; else { await db.insert(packages).values(pkg); added++; }
  }
  await db.update(packages).set({ active: false }).where(inArray(packages.name, LEGACY_PACKAGE_NAMES));
  console.log(`packages synced: ${added} added, ${updated} updated`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
