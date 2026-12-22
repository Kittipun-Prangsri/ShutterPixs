import 'server-only';
const hits = new Map<string, number[]>();
/** In-memory sliding window. Swap for Redis/Upstash when running multiple instances. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return false; }
  arr.push(now); hits.set(key, arr);
  return true;
}

import { headers } from 'next/headers';
/** Best-effort client IP. Behind Cloudflare Tunnel (app bound to 127.0.0.1) cf-connecting-ip is set by Cloudflare. */
export async function clientIp() {
  const h = await headers();
  return h.get('cf-connecting-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}
