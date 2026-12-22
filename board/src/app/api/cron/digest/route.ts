import { createHash, timingSafeEqual } from 'node:crypto';
import { buildDigest } from '@/lib/digest';
import { lineEnabled, pushAdmin } from '@/lib/line';
import { todayTH } from '@/lib/dates';
export const dynamic = 'force-dynamic';

const h = (s: string) => createHash('sha256').update(s).digest();
let lastSent = ''; // in-memory guard: a duplicate trigger on the same day (or a retry) won't message twice

/** Called once a day by an external scheduler (Windows Task Scheduler / cron) with `Authorization: Bearer $CRON_SECRET`. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !lineEnabled()) return new Response('digest not configured', { status: 503 });
  const given = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!timingSafeEqual(h(given), h(secret))) return new Response('unauthorized', { status: 401 });
  const today = todayTH();
  if (lastSent === today) return Response.json({ sent: false, reason: 'already-sent-today' });
  const d = await buildDigest();
  if (!d) return Response.json({ sent: false, reason: 'nothing-to-report' });
  await pushAdmin(d.text);
  lastSent = today;
  return Response.json({ sent: true, jobs: d.jobs, pending: d.pending });
}
