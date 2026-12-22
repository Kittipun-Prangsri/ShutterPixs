import 'server-only';
import { and, gte, lte, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, bookingBlocks } from '@/db/schema';
import { daysInMonth, todayTH } from './dates';

/** Jobs allowed per day (pending + confirmed count; cancelled/completed-in-past do not block). */
export const DAILY_CAPACITY = Math.max(1, Number(process.env.BOOKING_DAILY_CAPACITY) || 1);
export const ACTIVE = ['pending', 'confirmed', 'completed'] as const; // cancelled frees the slot

export type DayState = 'available' | 'full' | 'blocked' | 'past';
export type Day = { date: string; state: DayState; taken: number; left: number; reason?: string };

export async function monthAvailability(ym: string): Promise<Map<string, Day>> {
  const from = `${ym}-01`, to = `${ym}-${String(daysInMonth(ym)).padStart(2, '0')}`;
  const [counts, blocks] = await Promise.all([
    db.select({ date: bookings.eventDate, n: sql<number>`count(*)::int` }).from(bookings)
      .where(and(gte(bookings.eventDate, from), lte(bookings.eventDate, to), inArray(bookings.status, [...ACTIVE]))).groupBy(bookings.eventDate),
    db.select().from(bookingBlocks).where(and(gte(bookingBlocks.date, from), lte(bookingBlocks.date, to))),
  ]);
  const taken = new Map(counts.map((c) => [c.date, c.n]));
  const blocked = new Map(blocks.map((b) => [b.date, b.reason]));
  const today = todayTH();
  const out = new Map<string, Day>();
  for (let d = 1; d <= daysInMonth(ym); d++) {
    const date = `${ym}-${String(d).padStart(2, '0')}`;
    const n = taken.get(date) ?? 0;
    const state: DayState = date < today ? 'past' : blocked.has(date) ? 'blocked' : n >= DAILY_CAPACITY ? 'full' : 'available';
    out.set(date, { date, state, taken: n, left: Math.max(0, DAILY_CAPACITY - n), reason: blocked.get(date) });
  }
  return out;
}
