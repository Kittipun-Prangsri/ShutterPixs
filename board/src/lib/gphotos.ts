import 'server-only';
import { GP_IMG_RE } from './imgsrc';

/**
 * Read a *public shared album* page and extract image base URLs (we store only the URLs, never the files).
 * Unofficial: Google has no public API for this and may change the page format at any time, so every step fails soft.
 * SSRF defence: only these hosts are ever requested, redirects are followed manually and each hop is re-checked.
 */
const HOSTS = new Set(['photos.app.goo.gl', 'photos.google.com']);
export const MAX_IMPORT = 60;
const MAX_HTML = 6 * 1024 * 1024;

export function normalizeAlbumUrl(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || !HOSTS.has(u.hostname) || u.username || u.password || (u.port && u.port !== '443')) return null;
  if (u.hostname === 'photos.google.com' && !u.pathname.startsWith('/share/')) return null;
  if (u.hostname === 'photos.app.goo.gl' && u.pathname.length < 3) return null;
  return u.toString();
}

export type AlbumImage = { url: string; width: number; height: number };

/** Pure parser (unit-tested): finds ["https://lh3.googleusercontent.com/pw/<id>",<w>,<h> entries. */
export function parseAlbumHtml(html: string): AlbumImage[] {
  const text = html.replace(/\\\//g, '/').replace(/\\u003d/g, '=');
  const re = /\["(https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]+)",(\d{2,5}),(\d{2,5})/g;
  const seen = new Set<string>(); const out: AlbumImage[] = [];
  for (const m of text.matchAll(re)) {
    const [, url, w, h] = m;
    if (!GP_IMG_RE.test(url) || seen.has(url)) continue;
    const width = Number(w), height = Number(h);
    if (width < 50 || height < 50 || width > 20000 || height > 20000) continue;
    seen.add(url); out.push({ url, width, height });
    if (out.length >= MAX_IMPORT) break;
  }
  return out;
}

export type AlbumResult = { ok: true; albumUrl: string; images: AlbumImage[] } | { ok: false; error: string };

export async function fetchAlbum(raw: string): Promise<AlbumResult> {
  const first = normalizeAlbumUrl(raw);
  if (!first) return { ok: false, error: 'ลิงก์ต้องเป็นลิงก์อัลบั้มที่แชร์จาก Google Photos (photos.app.goo.gl/… หรือ photos.google.com/share/…)' };
  let url: string = first;
  try {
    for (let hop = 0; hop < 4; hop++) {
      const res: Response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12_000),
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; ShutterPixsBot/1.0)', 'accept-language': 'en-US,en;q=0.8', accept: 'text/html' } });
      if (res.status >= 300 && res.status < 400) {
        const loc: string | null = res.headers.get('location');
        const next: string | null = loc ? normalizeAlbumUrl(new URL(loc, url).toString()) : null;
        if (!next) return { ok: false, error: 'ลิงก์นี้ไม่ได้ชี้ไปยังอัลบั้ม Google Photos ที่แชร์' };
        url = next; continue;
      }
      if (!res.ok || !res.body) return { ok: false, error: 'เปิดอัลบั้มไม่ได้ ตรวจสอบว่าแชร์แบบ "ทุกคนที่มีลิงก์" แล้ว' };
      // Read with a hard size cap.
      const reader = res.body.getReader(); const chunks: Uint8Array[] = []; let n = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > MAX_HTML) { await reader.cancel(); break; } chunks.push(value); }
      const images = parseAlbumHtml(Buffer.concat(chunks).toString('utf8'));
      if (!images.length) return { ok: false, error: 'ไม่พบรูปในอัลบั้ม อาจเป็นเพราะยังไม่ได้แชร์เป็นสาธารณะ หรือ Google เปลี่ยนรูปแบบหน้า' };
      return { ok: true, albumUrl: url, images };
    }
    return { ok: false, error: 'ลิงก์เปลี่ยนเส้นทางมากเกินไป' };
  } catch { return { ok: false, error: 'ดึงข้อมูลอัลบั้มไม่สำเร็จ ลองใหม่อีกครั้ง' }; }
}
