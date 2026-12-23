import 'server-only';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings } from '@/db/schema';
import { todayTH } from './dates';

/** QT-YYYYMM-NNN, assigned the first time a quotation is opened and then frozen. Serialised so two simultaneous first-opens can't share a number. */
export async function ensureQuoteNo(bookingId: string): Promise<{ no: string; date: string } | null> {
  const [cur] = await db.select({ no: bookings.quoteNo, date: bookings.quoteDate }).from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!cur) return null;
  if (cur.no && cur.date) return { no: cur.no, date: cur.date };
  const today = todayTH(), prefix = `QT-${today.slice(0, 4)}${today.slice(5, 7)}-`;
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('quote-no'))`);
    const [again] = await tx.select({ no: bookings.quoteNo, date: bookings.quoteDate }).from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (again?.no && again.date) return { no: again.no, date: again.date };
    const [{ n }] = await tx.select({ n: sql<number>`coalesce(max(substring(${bookings.quoteNo} from '[0-9]+$')::int), 0)` }).from(bookings).where(sql`${bookings.quoteNo} like ${prefix + '%'}`);
    const no = `${prefix}${String(n + 1).padStart(3, '0')}`;
    await tx.update(bookings).set({ quoteNo: no, quoteDate: today }).where(and(eq(bookings.id, bookingId), isNull(bookings.quoteNo)));
    return { no, date: today };
  });
}

/** "9 มกราคม พ.ศ. 2570" style dates for documents. */
export const thaiDate = (iso: string, weekday = false) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('th-TH', { ...(weekday ? { weekday: 'long' as const } : {}), day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
