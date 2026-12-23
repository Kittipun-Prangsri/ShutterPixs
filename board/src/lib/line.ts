import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Minimal LINE Messaging API client (plain fetch, no SDK). Everything is a no-op / 503 until the env vars are set. */
const API = (process.env.LINE_API_BASE || 'https://api.line.me').replace(/\/$/, ''); // override only for local tests
export const lineEnabled = () => !!(process.env.LINE_CHANNEL_ACCESS_TOKEN && process.env.LINE_CHANNEL_SECRET);

/** LINE signs the RAW request body with the channel secret (HMAC-SHA256, base64). Constant-time compare. */
export function verifySignature(raw: string, signature: string | null, secret = process.env.LINE_CHANNEL_SECRET || '') {
  if (!signature || !secret) return false;
  const expected = createHmac('sha256', secret).update(raw).digest();
  let given: Buffer; try { given = Buffer.from(signature, 'base64'); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Msg = { type: 'text'; text: string };
async function call(path: string, body: unknown) {
  const res = await fetch(API + path, { method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}` }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`LINE ${path} ${res.status}`);
}
export type BotReply = string | { text: string; flex: Record<string, unknown> };
/** Replies with a Flex card when given one; if LINE rejects the card, falls back to its plain-text version so the customer always gets an answer. */
export async function reply(replyToken: string, r: BotReply) {
  if (typeof r === 'string') return replyText(replyToken, r);
  try { await call('/v2/bot/message/reply', { replyToken, messages: [{ type: 'flex', altText: r.text.replace(/\s+/g, ' ').slice(0, 390), contents: r.flex }] }); }
  catch (e) { console.error('[line] flex failed, sending text:', e instanceof Error ? e.message : e); await replyText(replyToken, r.text); }
}
export const replyText = (replyToken: string, text: string) => call('/v2/bot/message/reply', { replyToken, messages: [{ type: 'text', text: text.slice(0, 4900) } satisfies Msg] });

/** Push a message to the studio owner (LINE_ADMIN_USER_ID). Best effort: never throws, never blocks a booking. */
export async function pushAdmin(text: string, flex?: Record<string, unknown> | null) {
  const to = process.env.LINE_ADMIN_USER_ID;
  if (!lineEnabled() || !to) return;
  if (flex) {
    try { await call('/v2/bot/message/push', { to, messages: [{ type: 'flex', altText: text.replace(/\s+/g, ' ').slice(0, 390), contents: flex }] }); return; }
    catch (e) { console.error('[line] flex push failed, sending text:', e instanceof Error ? e.message : e); }
  }
  try { await call('/v2/bot/message/push', { to, messages: [{ type: 'text', text: text.slice(0, 4900) } satisfies Msg] }); }
  catch (e) { console.error('[line] push failed:', e instanceof Error ? e.message : e); }
}
