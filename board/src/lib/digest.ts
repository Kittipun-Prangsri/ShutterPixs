import 'server-only';
import { and, asc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { todayTH } from './dates';

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');

/** Daily owner summary: tomorrow's jobs + bookings still waiting for confirmation. Returns null when there is nothing worth a message. */
export async function buildDigest(): Promise<{ text: string; jobs: number; pending: number } | null> {
  const today = todayTH(), tomorrow = addDays(today, 1);
  const [jobs, [p], [w]] = await Promise.all([
    db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId))
      .where(and(eq(bookings.eventDate, tomorrow), eq(bookings.isTest, false), inArray(bookings.status, ['pending', 'confirmed']))).orderBy(asc(bookings.createdAt)),
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(and(eq(bookings.status, 'pending'), eq(bookings.isTest, false), gte(bookings.eventDate, today))),
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(and(inArray(bookings.status, ['pending', 'confirmed']), eq(bookings.isTest, false), gte(bookings.eventDate, today), lte(bookings.eventDate, addDays(today, 7)))),
  ]);
  if (!jobs.length && !p.n) return null;
  const lines = [`📅 สรุปประจำวัน ${today}`];
  if (jobs.length) {
    lines.push(`\nพรุ่งนี้ (${tomorrow}) มี ${jobs.length} งาน`);
    for (const { b, pkg } of jobs) lines.push(`• ${pkg} — ${b.customerName} (${b.customerPhone})${b.status === 'pending' ? ' ⚠️ ยังไม่ยืนยัน' : ''}`);
  } else lines.push('\nพรุ่งนี้ไม่มีงาน');
  lines.push(`\nงาน 7 วันข้างหน้า: ${w.n} งาน`);
  if (p.n) lines.push(`รอยืนยัน: ${p.n} รายการ${SITE ? `\n${SITE}/booking/admin?s=pending` : ''}`);
  return { text: lines.join('\n'), jobs: jobs.length, pending: p.n };
}
