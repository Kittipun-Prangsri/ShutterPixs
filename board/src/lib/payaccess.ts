import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings } from '@/db/schema';
import { currentUser } from './auth';
import { validPayToken } from './paytoken';

/** Who may act on a booking's payments: an admin, the signed-in owner, or a guest holding the signed pay token. */
export async function canPay(bookingId: string, token: string | undefined) {
  const me = await currentUser();
  if (me?.role === 'admin') return true;
  if (me) { const [b] = await db.select({ u: bookings.userId }).from(bookings).where(eq(bookings.id, bookingId)).limit(1); if (b?.u === me.id) return true; }
  return validPayToken(token, bookingId);
}
