import { notFound } from 'next/navigation';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { bookings } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { baht } from '@/lib/format';
import { setBookingStatus } from '../../actions';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการคิวจอง', robots: { index: false } };
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

export default async function BookingAdmin() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound(); // hide the page's existence from everyone else
  const rows = await db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">จัดการคิวจอง</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{['รหัส', 'ลูกค้า', 'งาน', 'วันที่', 'ราคา', 'สถานะ'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t border-line align-top">
                <td className="p-3 font-mono text-xs">{b.id}</td>
                <td className="p-3"><div className="font-semibold">{b.customerName}</div><div className="text-muted">{b.customerPhone}{b.customerLineId && ` · LINE ${b.customerLineId}`}</div></td>
                <td className="p-3">{b.eventType}<div className="max-w-xs text-muted">{b.details}</div></td>
                <td className="p-3 whitespace-nowrap">{b.eventDate}</td>
                <td className="p-3">{baht(b.totalPrice)}</td>
                <td className="p-3"><div className="flex flex-wrap gap-1">{STATUSES.map((s) => (
                  <form key={s} action={setBookingStatus.bind(null, b.id, s)}><button className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.status === s ? 'bg-brand text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>{s}</button></form>
                ))}</div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-muted">ยังไม่มีรายการจอง</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
