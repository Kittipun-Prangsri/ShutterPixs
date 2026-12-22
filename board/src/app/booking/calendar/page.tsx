import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthAvailability, DAILY_CAPACITY, type Day } from '@/lib/availability';
import { addMonths, isValidMonth, monthLabel, todayTH, weekdayOf, MAX_MONTHS_AHEAD } from '@/lib/dates';

export const metadata: Metadata = { title: 'ปฏิทินคิวว่าง' };
export const dynamic = 'force-dynamic';
const WEEK = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

const STYLE: Record<Day['state'], string> = {
  available: 'border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-500 hover:bg-emerald-500/20',
  full: 'border-red-500/30 bg-red-500/10 text-muted',
  blocked: 'border-line bg-surface2 text-muted',
  past: 'border-transparent text-muted',
};

export default async function Calendar({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const thisMonth = todayTH().slice(0, 7);
  const raw = (await searchParams).m ?? '';
  const ym = isValidMonth(raw) && raw >= thisMonth && raw <= addMonths(thisMonth, MAX_MONTHS_AHEAD) ? raw : thisMonth;
  const days = [...(await monthAvailability(ym)).values()];
  const lead = weekdayOf(days[0].date);
  const prev = addMonths(ym, -1), next = addMonths(ym, 1);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header><h1 className="text-3xl font-extrabold">ปฏิทินคิวว่าง</h1>
        <p className="text-muted">เลือกวันที่ว่างเพื่อจอง · รับ {DAILY_CAPACITY} งาน/วัน · ข้อมูลลูกค้าท่านอื่นไม่แสดงในปฏิทิน</p></header>
      <div className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          {ym > thisMonth ? <Link aria-label="เดือนก่อนหน้า" className="btn btn-ghost !p-2.5" href={`?m=${prev}`}><ChevronLeft className="size-5" /></Link> : <span className="size-10" />}
          <h2 className="text-xl font-bold">{monthLabel(ym)}</h2>
          {ym < addMonths(thisMonth, MAX_MONTHS_AHEAD) ? <Link aria-label="เดือนถัดไป" className="btn btn-ghost !p-2.5" href={`?m=${next}`}><ChevronRight className="size-5" /></Link> : <span className="size-10" />}
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center sm:gap-2">
          {WEEK.map((w) => <div key={w} className="pb-1 text-xs font-semibold text-muted">{w}</div>)}
          {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
          {days.map((d) => {
            const cell = (
              <>
                <span className="text-sm font-bold">{Number(d.date.slice(8))}</span>
                <span className="mt-0.5 block text-[10px] leading-tight">
                  {d.state === 'available' ? (DAILY_CAPACITY > 1 ? `ว่าง ${d.left}` : 'ว่าง') : d.state === 'full' ? 'เต็ม' : d.state === 'blocked' ? 'ปิดรับ' : ''}
                </span>
                <span className="sr-only"> วันที่ {d.date}{d.state === 'available' ? ' จองวันนี้' : d.state === 'past' ? ' ผ่านไปแล้ว' : ''}</span>
              </>
            );
            const cls = `flex aspect-square flex-col items-center justify-center rounded-xl border transition ${STYLE[d.state]}`;
            return d.state === 'available'
              ? <Link key={d.date} href={`/booking?date=${d.date}#form`} className={cls}>{cell}</Link>
              : <div key={d.date} className={cls}>{cell}</div>;
          })}
        </div>
        <ul className="mt-5 flex flex-wrap gap-4 text-xs text-muted">
          <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-emerald-500/50 bg-emerald-500/20" />ว่าง (กดเพื่อจอง)</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-red-500/40 bg-red-500/15" />คิวเต็ม</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-line bg-surface2" />ปิดรับ</li>
        </ul>
      </div>
      <p className="text-center text-sm text-muted">จองแล้ว? <Link href="/booking/status" className="text-brand underline">เช็คสถานะและลำดับคิวของคุณ</Link></p>
    </div>
  );
}
