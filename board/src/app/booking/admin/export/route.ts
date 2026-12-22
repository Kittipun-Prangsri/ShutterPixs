import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { csvRow } from '@/lib/csv';
import { todayTH } from '@/lib/dates';
export const dynamic = 'force-dynamic';

const STATUS_TH = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;

/** Admin-only CSV of bookings by event year (?year=YYYY, default current). Everyone else gets 404, like the admin pages. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (me?.role !== 'admin') return new Response('Not found', { status: 404 });
  const y = new URL(req.url).searchParams.get('year') ?? '';
  const year = /^\d{4}$/.test(y) ? y : todayTH().slice(0, 4);
  const rows = await db.select({ b: bookings, pkg: packages.name }).from(bookings).innerJoin(packages, eq(packages.id, bookings.packageId))
    .where(and(gte(bookings.eventDate, `${year}-01-01`), lte(bookings.eventDate, `${year}-12-31`))).orderBy(asc(bookings.eventDate), asc(bookings.createdAt));
  const lines = [csvRow(['รหัสจอง', 'วันที่งาน', 'แพ็กเกจ', 'ลูกค้า', 'เบอร์โทร', 'LINE', 'สถานะ', 'ราคา', 'ชำระแล้ว', 'ค้างชำระ', 'รายละเอียด', 'สร้างเมื่อ'])];
  for (const { b, pkg } of rows) {
    lines.push(csvRow([b.id, b.eventDate, pkg, b.customerName, b.customerPhone, b.customerLineId ?? '', STATUS_TH[b.status], b.totalPrice, b.paidAmount,
      b.status === 'cancelled' ? 0 : Math.max(0, b.totalPrice - b.paidAmount), b.details, b.createdAt.toISOString()]));
  }
  return new Response('\uFEFF' + lines.join('\r\n') + '\r\n', {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="shutterpixs-bookings-${year}.csv"`, 'cache-control': 'no-store' },
  });
}
