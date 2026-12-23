import { NextResponse, type NextRequest } from 'next/server';
import { canPay } from '@/lib/payaccess';
import { payToken } from '@/lib/paytoken';
import { clientIp, rateLimit } from '@/lib/rate';
import { pageToPdf, selfBase } from '@/lib/pdf';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const text = (s: string, status: number) => new NextResponse(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

/** GET /booking/doc/pdf?id=&t=&type=booking|quote → the same document as the print page, as a downloadable PDF. Same access rule as the page. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const id = (sp.get('id') ?? '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase().slice(0, 30), t = (sp.get('t') ?? '').slice(0, 600);
  const type = sp.get('type') === 'quote' ? 'quote' : sp.get('type') === 'booking' ? 'booking' : null;
  if (!type || !id || !(await canPay(id, t))) return text('ไม่พบเอกสาร', 404);
  if (!rateLimit(`pdf:${await clientIp()}`, 12, 10 * 60_000)) return text('ขอไฟล์ถี่เกินไป กรุณาลองใหม่ในอีกสักครู่', 429);
  try {
    // The internal request carries a fresh signed token, so it works for admins and signed-in owners too.
    const url = `${selfBase(req.nextUrl.origin)}/booking/doc?id=${id}&t=${encodeURIComponent(await payToken(id))}&type=${type}`;
    const pdf = await pageToPdf(url);
    return new NextResponse(new Uint8Array(pdf), { headers: {
      'content-type': 'application/pdf', 'cache-control': 'no-store',
      'content-disposition': `attachment; filename="${type === 'quote' ? 'quotation' : 'booking'}-${id}.pdf"` } });
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    console.error('[pdf] failed:', m);
    if (m === 'NO_BROWSER') return text('เซิร์ฟเวอร์ยังไม่พบ Chrome/Edge สำหรับสร้าง PDF (ตั้งค่า PDF_BROWSER_PATH) กรุณาใช้ปุ่มพิมพ์แทน', 503);
    if (m === 'BUSY') return text('ระบบกำลังสร้างไฟล์ให้ผู้อื่น กรุณาลองใหม่ในอีกสักครู่', 503);
    return text('สร้าง PDF ไม่สำเร็จ กรุณาลองใหม่ หรือใช้ปุ่มพิมพ์', 500);
  }
}
