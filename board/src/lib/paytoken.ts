import 'server-only';
import { SignJWT, jwtVerify } from 'jose';

/** Guests have no account, so the success page hands out a signed, expiring capability for ONE booking (14 days). */
function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) { if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET is required in production'); return new TextEncoder().encode('dev-only-insecure-secret-change-me'); }
  return new TextEncoder().encode(s);
}
export const payToken = (bookingId: string) => new SignJWT({ k: 'pay' }).setProtectedHeader({ alg: 'HS256' }).setSubject(bookingId).setIssuedAt().setExpirationTime('14d').sign(secret());
export async function validPayToken(token: string | undefined, bookingId: string) {
  if (!token || token.length > 600) return false;
  try { const { payload } = await jwtVerify(token, secret()); return payload.k === 'pay' && payload.sub === bookingId; } catch { return false; }
}
