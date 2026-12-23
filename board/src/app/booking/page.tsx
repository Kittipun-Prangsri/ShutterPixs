import type { Metadata } from 'next';
import Link from 'next/link';
import { asc, eq } from 'drizzle-orm';
import { Check } from 'lucide-react';
import { db } from '@/db';
import { packages } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { baht } from '@/lib/format';
import { todayTH, isValidDate } from '@/lib/dates';
import { Form, Field } from '@/components/Form';
import { createBooking } from '../actions';
export const metadata: Metadata = { title: 'จองช่างภาพ' };
export const dynamic = 'force-dynamic';
const TYPE: Record<string, string> = { wedding: '💍 งานแต่ง', ordination: '🙏 งานบวช', graduation: '🎓 รับปริญญา', event: '🎉 อีเวนต์', other: '📷 อื่น ๆ' };

export default async function Booking({ searchParams }: { searchParams: Promise<{ date?: string; pkg?: string }> }) {
  const sp = await searchParams; const pre = sp.date;
  const [pkgs, me] = await Promise.all([db.select().from(packages).where(eq(packages.active, true)).orderBy(asc(packages.eventType), asc(packages.price)), currentUser()]);
  const today = todayTH();
  const prePkg = pkgs.find((p) => p.name === sp.pkg)?.id;
  const preDate = pre && isValidDate(pre) && pre >= today ? pre : undefined;
  return (
    <div className="space-y-8">
      <header><h1 className="text-3xl font-extrabold">จองช่างภาพ</h1><p className="text-muted">เลือกแพ็กเกจและวันงาน เราจะติดต่อกลับเพื่อยืนยันคิว</p>
        <div className="mt-3 flex flex-wrap gap-2"><Link href="/pricing" className="btn btn-ghost !py-2 text-sm">💰 เรทราคาและรายละเอียดแพ็กเกจ</Link><Link href="/booking/calendar" className="btn btn-ghost !py-2 text-sm">📅 ดูปฏิทินคิวว่าง</Link><Link href="/booking/status" className="btn btn-ghost !py-2 text-sm">🔎 เช็คสถานะการจอง</Link></div></header>
      <div className="grid gap-8 lg:grid-cols-[1fr_26rem]">
        <section className="grid gap-3 sm:grid-cols-2 content-start">
          {pkgs.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="text-sm text-muted">{TYPE[p.eventType] ?? p.eventType}</div>
              <h2 className="mt-1 text-lg font-bold">{p.name}</h2>
              <div className="my-2 text-2xl font-extrabold text-brand">{baht(p.price)}</div>
              <p className="flex gap-2 text-sm text-muted"><Check className="mt-0.5 size-4 shrink-0 text-ok" />{p.description}</p>
            </div>
          ))}
          {!pkgs.length && <p className="card p-8 text-muted">ยังไม่มีแพ็กเกจ (รัน npm run db:seed)</p>}
        </section>
        <aside id="form" className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="mb-4 text-lg font-bold">แบบฟอร์มจอง</h2>
          <Form action={createBooking} submit="ส่งคำขอจอง">
            {/* Bot traps: humans never see or fill this field, and can't submit within ~2s of the page rendering. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>เว็บไซต์ (ห้ามกรอก)<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <input type="hidden" name="ts" value={Date.now()} />
            <Field label="แพ็กเกจ"><select name="packageId" required defaultValue={prePkg} className="input">{Object.entries(TYPE).map(([t, label]) => { const list = pkgs.filter((p) => p.eventType === t); return list.length ? <optgroup key={t} label={label}>{list.map((p) => <option key={p.id} value={p.id}>{p.name} — {baht(p.price)}</option>)}</optgroup> : null; })}</select></Field>
            <Field label="ชื่อผู้จอง"><input name="customerName" required defaultValue={me?.displayName} className="input" /></Field>
            <Field label="เบอร์โทร"><input name="customerPhone" required inputMode="tel" className="input" /></Field>
            <Field label="LINE ID (ถ้ามี)"><input name="customerLineId" className="input" /></Field>
            <Field label="วันที่จัดงาน"><input name="eventDate" type="date" required min={today} defaultValue={preDate} className="input" /></Field>
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-sm font-medium text-muted">รายละเอียดงานสำหรับออกใบเสนอราคา (ไม่บังคับ)</summary>
              <div className="mt-3 space-y-4">
                <Field label="ชื่อเจ้าภาพ / ผู้ว่าจ้าง"><input name="hostName" maxLength={120} className="input" /></Field>
                <Field label="ชื่องาน / วาระ (เช่น งานอุปสมบท นายสมชาย)"><input name="eventName" maxLength={120} className="input" /></Field>
                <Field label="วัน-เวลา (เช่น พิธีเช้า 07.00 น. งานเลี้ยง 18.00 น.)"><input name="eventTime" maxLength={200} className="input" /></Field>
                <Field label="สถานที่จัดงาน"><input name="venue" maxLength={300} className="input" /></Field>
              </div>
            </details>
            <Field label="รายละเอียดเพิ่มเติม"><textarea name="details" rows={3} className="input" /></Field>
          </Form>
        </aside>
      </div>
    </div>
  );
}
