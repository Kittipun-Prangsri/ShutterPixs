import 'server-only';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

/**
 * Renders one of our own pages to an A4 PDF with a locally installed Chrome/Edge (no browser is bundled).
 * Windows always ships Edge, so this works on the studio server without extra installs; override with PDF_BROWSER_PATH.
 */
const CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];
export const browserPath = () => [process.env.PDF_BROWSER_PATH, ...CANDIDATES].find((p) => p && existsSync(p));

/** Where this server can reach itself (cloudflared forwards to a localhost port; the public https URL would loop through the tunnel). */
export function selfBase(reqOrigin: string) {
  if (process.env.INTERNAL_BASE_URL) return process.env.INTERNAL_BASE_URL.replace(/\/$/, '');
  const argvPort = (() => { const a = process.argv, i = a.findIndex((x) => x === '-p' || x === '--port'); return i >= 0 ? a[i + 1] : undefined; })();
  const port = process.env.PORT || argvPort;
  return port ? `http://127.0.0.1:${port}` : reqOrigin;
}

let running = 0;
export async function pageToPdf(url: string): Promise<Buffer> {
  const exe = browserPath();
  if (!exe) throw new Error('NO_BROWSER');
  if (running >= 2) throw new Error('BUSY');
  running++;
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--disable-gpu', '--no-first-run', '--disable-extensions', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])] });
  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(25_000);
    await page.emulateMediaType('print');
    const res = await page.goto(url, { waitUntil: 'networkidle0' });
    if (!res || !res.ok()) throw new Error('PAGE_' + (res?.status() ?? 'FAIL'));
    await page.evaluate(() => document.fonts.ready);
    return Buffer.from(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
  } finally { running--; await browser.close().catch(() => {}); }
}
