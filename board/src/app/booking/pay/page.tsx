import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { Landmark, QrCode, ShieldCheck } from 'lucide-react';
import { baht } from '@/lib/format';
import { bookingMoney } from '@/lib/payments';
import { canPay } from '@/lib/payaccess';
import { promptPayPayload } from '@/lib/promptpay';
import { CopyButton } from '@/components/CopyButton';
import { Form, Field } from '@/components/Form';
import { openPayment, submitSlip } from '../../payment-actions';
export const metadata = { title: 'ชำระเงิน', robots: { index: false } };
export const dynamic = 'force-dynamic';
const PAY_TH = { pending: 'รอตรวจสลิป', confirmed: 'ยืนยันแล้ว', rejected: 'ไม่ผ่าน' } as const;

export default async function Pay({ searchParams }: { searchParams: Promise<{ id?: string; t?: string }> }) {
  const sp = await searchParams;
  const id = (sp.id ?? '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase().slice(0, 30), t = (sp.t ?? '').slice(0, 600);
  if (!id || !(await canPay(id, t))) {
    return (
      <div className="card mx-auto max-w-md space-y-4 p-8">
        <h1 className="text-xl font-extrabold">ชำระเงิน / แนบสลิป</h1>
        <p className="text-sm text-muted">กรอกรหัสจองและเบอร์โทรที่ใช้จอง เพื่อเปิดหน้าชำระเงินของคุณ</p>
        <Form action={openPayment} submit="เปิดหน้าชำระเงิน">
          <Field label="รหัสจอง"><input name="id" required defaultValue={id} placeholder="SP-20261224-123456" className="input" autoComplete="off" /></Field>
          <Field label="เบอร์โทร"><input name="phone" required inputMode="tel" className="input" autoComplete="tel" /></Field>
        </Form>
      </div>
    );
  }
  const m = await bookingMoney(id); if (!m) notFound();
  const { booking: b, cfg } = m;
  const hasPromptPay = !!cfg.promptpayId, hasBank = cfg.banks.length > 0;
  let qr = '';
  if (hasPromptPay && m.dueNow > 0) { try { qr = `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(promptPayPayload(cfg.promptpayId, m.dueNow), { type: 'svg', margin: 1 })).toString('base64')}`; } catch { qr = ''; } }
  const paid = m.remaining <= 0, cancelled = b.status === 'cancelled';
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header><p className="font-mono text-sm text-muted">{b.id}</p><h1 className="text-2xl font-extrabold">ชำระเงินการจอง</h1></header>

      <section aria-labelledby="sum-h" className="card space-y-2 p-5 text-sm">
        <h2 id="sum-h" className="sr-only">สรุปยอด</h2>
        <div className="flex justify-between"><span className="text-muted">แพ็กเกจ</span><b>{m.pkg}</b></div>
        <div className="flex justify-between"><span className="text-muted">วันงาน</span><b>{b.eventDate}</b></div>
        <div className="flex justify-between"><span className="text-muted">ราคารวม</span><b>{baht(b.totalPrice)}</b></div>
        <div className="flex justify-between"><span className="text-muted">ยอดมัดจำที่ต้องชำระ</span><b>{baht(m.deposit)}</b></div>
        <div className="flex justify-between"><span className="text-muted">ชำระและยืนยันแล้ว</span><b className="text-ok">{baht(b.paidAmount)}</b></div>
        {m.pendingTotal > 0 && <div className="flex justify-between"><span className="text-muted">แจ้งโอนแล้ว รอตรวจ</span><b className="text-warn">{baht(m.pendingTotal)}</b></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base"><span className="font-semibold">ยอดคงเหลือ{m.depositDue <= 0 && ' (ชำระวันงาน/หลังเสร็จงาน)'}</span><b className="text-brand">{baht(m.remaining)}</b></div>
      </section>

      {!cancelled && (
        <section aria-labelledby="docs-h" className="card p-5 text-sm">
          <h2 id="docs-h" className="font-bold">เอกสารของคุณ</h2>
          <p className="mt-1 text-muted">เปิดดู พิมพ์ หรือบันทึกเป็น PDF ได้</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {([['booking', 'ใบจอง'], ['quote', 'ใบเสนอราคา / ใบแจ้งยอดมัดจำ']] as const).map(([ty, label]) => (
              <a key={ty} href={`/booking/doc?id=${b.id}&type=${ty}${t ? `&t=${encodeURIComponent(t)}` : ''}`} target="_blank" rel="noopener" className="rounded-full bg-surface2 px-4 py-2 font-semibold hover:text-brand">{label}</a>))}
          </div>
        </section>)}

      {cancelled && <p role="status" className="card p-5 text-sm text-bad">การจองนี้ถูกยกเลิกแล้ว</p>}
      {paid && !cancelled && <p role="status" className="card p-5 text-sm text-ok">ชำระครบแล้ว ขอบคุณครับ 🙏</p>}

      {!paid && !cancelled && (
        <>
          <section aria-labelledby="how-h" className="card space-y-4 p-5">
            <h2 id="how-h" className="font-bold">{m.kindNow === 'deposit' ? 'ชำระมัดจำเพื่อล็อกคิว' : 'ชำระส่วนที่เหลือ'} <span className="text-brand">{baht(m.dueNow)}</span></h2>
            {!hasPromptPay && !hasBank && <p className="text-sm text-muted">ยังไม่เปิดรับชำระออนไลน์ กรุณาติดต่อทีมงาน</p>}
            {hasPromptPay && qr && (
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface2 p-4 text-center">
                <p className="flex items-center gap-2 text-sm font-semibold"><QrCode className="size-4 text-brand" aria-hidden />สแกนจ่ายด้วยพร้อมเพย์ (ยอดใส่ให้แล้ว)</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={`QR พร้อมเพย์ ยอด ${baht(m.dueNow)}`} width={240} height={240} className="rounded-xl bg-white p-2" />
                {cfg.promptpayName && <p className="text-sm">ชื่อบัญชี <b>{cfg.promptpayName}</b></p>}
                <p className="text-xs text-muted">ตรวจชื่อผู้รับและยอดในแอปธนาคารก่อนกดยืนยัน</p>
              </div>
            )}
            {hasBank && cfg.banks.map((a) => (
              <div key={a.number} className="space-y-1 rounded-2xl border border-line p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold"><Landmark className="size-4 text-brand" aria-hidden />โอนเข้าบัญชี {a.bank}</p>
                <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-lg font-bold tracking-wider">{a.number}</span><CopyButton text={a.number.replace(/\D/g, '')} label="เลขบัญชี" /></div>
                <p className="text-muted">ชื่อบัญชี {a.name}</p>
              </div>
            ))}
          </section>

          {(hasPromptPay || hasBank) && (
            <section aria-labelledby="slip-h" className="card p-5">
              <h2 id="slip-h" className="mb-3 font-bold">แนบสลิปเพื่อแจ้งโอน</h2>
              <Form action={submitSlip} submit="ส่งสลิป">
                <input type="hidden" name="id" value={b.id} /><input type="hidden" name="t" value={t} />
                <fieldset className="space-y-2"><legend className="text-sm font-medium text-muted">โอนผ่าน</legend>
                  {hasPromptPay && <label className="flex items-center gap-2 text-sm"><input type="radio" name="method" value="promptpay" defaultChecked required />พร้อมเพย์ / สแกน QR</label>}
                  {hasBank && <label className="flex items-center gap-2 text-sm"><input type="radio" name="method" value="bank" defaultChecked={!hasPromptPay} required />โอนเข้าบัญชีธนาคาร</label>}
                </fieldset>
                <Field label="ยอดที่โอน (บาท)"><input name="amount" type="number" inputMode="numeric" min={1} max={m.remaining} step={1} required defaultValue={m.dueNow} className="input w-44" /></Field>
                <Field label="รูปสลิป (JPG, PNG, HEIC ไม่เกิน 10 MB)"><input name="slip" type="file" accept="image/*" required className="input" /></Field>
                <p className="flex gap-2 text-xs text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />สลิปเก็บเป็นส่วนตัว เฉพาะคุณและทีมงานเท่านั้นที่เปิดดูได้ ยอดจะนับเมื่อทีมงานตรวจสอบและยืนยันแล้ว</p>
              </Form>
            </section>
          )}
        </>
      )}

      {m.payments.length > 0 && (
        <section aria-labelledby="hist-h" className="card space-y-2 p-5 text-sm">
          <h2 id="hist-h" className="font-bold">ประวัติการแจ้งโอน</h2>
          <ul className="divide-y divide-line">
            {m.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <b>{baht(p.amount)}</b><span className="text-muted">{p.kind === 'deposit' ? 'มัดจำ' : 'ส่วนที่เหลือ'} · {p.method === 'promptpay' ? 'พร้อมเพย์' : 'โอนบัญชี'}</span>
                <span className={`rounded-full bg-surface2 px-2.5 py-0.5 text-xs font-semibold ${p.status === 'confirmed' ? 'text-ok' : p.status === 'rejected' ? 'text-bad' : 'text-warn'}`}>{PAY_TH[p.status as keyof typeof PAY_TH] ?? p.status}</span>
                {p.note && <span className="text-xs text-muted">({p.note})</span>}
                <Link href={`/booking/slip/${p.id}?t=${encodeURIComponent(t)}`} target="_blank" className="ml-auto text-xs text-brand underline">ดูสลิป</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-center text-sm text-muted"><Link href="/booking/status" className="text-brand underline">เช็คสถานะการจอง</Link></p>
    </div>
  );
}
