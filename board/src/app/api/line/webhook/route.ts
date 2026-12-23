import { lineEnabled, reply, replyText, verifySignature } from '@/lib/line';
import { WELCOME, buildReply } from '@/lib/linebot';
export const dynamic = 'force-dynamic';

/** LINE webhook: set the URL to https://<site>/api/line/webhook. Every request must carry a valid x-line-signature. */
export async function POST(req: Request) {
  if (!lineEnabled()) return new Response('LINE not configured', { status: 503 });
  const raw = await req.text();                      // signature is over the exact raw body
  if (raw.length > 200_000 || !verifySignature(raw, req.headers.get('x-line-signature'))) {
    console.warn('[line] webhook rejected: bad signature or oversized body');   // visible in pm2 logs; no body/ids logged
    return new Response('invalid signature', { status: 401 });
  }
  let events: { type?: string; replyToken?: string; message?: { type?: string; text?: string } }[] = [];
  try { events = (JSON.parse(raw) as { events?: typeof events }).events ?? []; } catch { return new Response('bad json', { status: 400 }); }
  console.log(`[line] webhook: ${events.length} event(s): ${events.slice(0, 10).map((e) => `${e.type ?? '?'}${e.message?.type ? '/' + e.message.type : ''}`).join(', ') || 'none'}`);   // types only, never text or user ids
  await Promise.all(events.slice(0, 10).map(async (e) => {
    if (!e.replyToken) return;
    try {
      if (e.type === 'follow') await replyText(e.replyToken, WELCOME);
      else if (e.type === 'message' && e.message?.type === 'text' && e.message.text) await reply(e.replyToken, await buildReply(e.message.text));
    } catch (err) { console.error('[line] event failed:', err instanceof Error ? err.message : err); }
  }));
  return new Response('ok');                          // always 200 for handled requests so LINE doesn't retry
}
export const GET = () => new Response('LINE webhook', { status: 200 });
