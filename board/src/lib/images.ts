import 'server-only';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { put } from './storage';

export const CATEGORIES = [
  ['wedding', '💍 งานแต่ง'], ['prewedding', '🌸 พรีเวดดิ้ง'], ['ordination', '🙏 งานบวช'],
  ['graduation', '🎓 รับปริญญา'], ['portrait', '🧑‍🎨 พอร์ตเทรต'], ['other', '📷 อื่น ๆ'],
] as const;
export const CATEGORY_KEYS = CATEGORIES.map((c) => c[0]) as string[];

export const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED = new Set(['jpeg', 'png', 'webp', 'heif', 'avif']);

/**
 * Decode with sharp (so the *content* is verified, not the client's MIME/extension),
 * auto-rotate, strip metadata (EXIF GPS etc.), then store a 2400px WebP + 640px thumbnail.
 */
export async function processAndStore(buf: Buffer) {
  const meta = await sharp(buf, { limitInputPixels: 80_000_000 }).metadata();
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error('รองรับเฉพาะ JPG, PNG, WebP, HEIC, AVIF');
  const base = sharp(buf, { limitInputPixels: 80_000_000 }).rotate(); // rotate() applies EXIF orientation; output has no metadata by default
  const full = await base.clone().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const thumb = await base.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
  const id = randomUUID();
  const key = `${id.slice(0, 2)}/${id}.webp`;
  const thumbKey = `${id.slice(0, 2)}/${id}-t.webp`;
  await put(key, full.data); await put(thumbKey, thumb);
  return { key, thumbKey, width: full.info.width, height: full.info.height, bytes: full.data.length };
}
