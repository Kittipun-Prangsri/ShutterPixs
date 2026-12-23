import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { payments } from '@/db/schema';
import { get, isPrivateKey } from '@/lib/storage';
import { canPay } from '@/lib/payaccess';

/** Slips are private: only an admin, the booking's signed-in owner, or a holder of that booking's signed pay token (?t=) can view one. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return new Response('Not found', { status: 404 });
  const [p] = await db.select({ bookingId: payments.bookingId, key: payments.slipKey }).from(payments).where(eq(payments.id, id)).limit(1);
  if (!p || !isPrivateKey(p.key) || !(await canPay(p.bookingId, new URL(req.url).searchParams.get('t') ?? undefined))) return new Response('Not found', { status: 404 });
  try { return new Response(new Uint8Array(await get(p.key)), { headers: { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } }); }
  catch { return new Response('Not found', { status: 404 }); }
}
