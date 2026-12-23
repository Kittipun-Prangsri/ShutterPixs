import 'server-only';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages, payments } from '@/db/schema';
import { put } from './storage';
import { depositFor, getPaymentConfig } from './site-settings';

export const MAX_SLIP_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(['jpeg', 'png', 'webp', 'heif', 'avif']);

/** Verify the image by decoding it, drop metadata (EXIF/GPS), cap the size, store as WebP under the PRIVATE namespace. */
export async function storeSlip(buf: Buffer) {
  const meta = await sharp(buf, { limitInputPixels: 60_000_000 }).metadata();
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error('รองรับเฉพาะรูป JPG, PNG, WebP, HEIC');
  const out = await sharp(buf, { limitInputPixels: 60_000_000 }).rotate().resize({ width: 1600, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const key = `p/${randomUUID()}.webp`;
  await put(key, out);
  return key;
}

/** Everything the pay page / admin needs about one booking's money. Only CONFIRMED slips count as received. */
export async function bookingMoney(id: string) {
  const [row] = await db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId)).where(eq(bookings.id, id)).limit(1);
  if (!row) return null;
  const { b } = row;
  const [cfg, pays] = await Promise.all([getPaymentConfig(), db.select().from(payments).where(eq(payments.bookingId, id)).orderBy(asc(payments.createdAt))]);
  const deposit = b.depositAmount ?? depositFor(b.totalPrice, cfg.depositPercent, cfg.depositFixed);
  const remaining = Math.max(0, b.totalPrice - b.paidAmount);
  const depositDue = Math.max(0, deposit - b.paidAmount);
  const pendingTotal = pays.filter((p) => p.status === 'pending').reduce((a, p) => a + p.amount, 0);
  return { booking: b, pkg: row.pkg, cfg, payments: pays, deposit, depositDue, remaining, pendingTotal, dueNow: depositDue > 0 ? depositDue : remaining, kindNow: (depositDue > 0 ? 'deposit' : 'balance') as 'deposit' | 'balance' };
}
