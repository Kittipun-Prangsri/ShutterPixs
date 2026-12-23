import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { packages } from '@/db/schema';
import { baht } from '@/lib/format';
import { bahtText } from '@/lib/baht-text';
import { bookingMoney } from '@/lib/payments';
import { canPay } from '@/lib/payaccess';
import { ensureQuoteNo, thaiDate } from '@/lib/docs';
import { getIssuer } from '@/lib/site-settings';
import { GROUPS } from '@/lib/pricing';
import { site } from '@/lib/site';
import { todayTH } from '@/lib/dates';
import { PrintButton } from '@/components/PrintButton';
export const metadata = { title: 'เอกสารการจอง', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS_BOOKING = { pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก' } as const;
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2 });
const Row = ({ k, v }: { k: string; v: string }) => v ? <div className="flex gap-2"><span className="w-40 shrink-0 text-neutral-600">{k}</span><b className="flex-1">{v}</b></div> : null;

export default async function Doc({ searchParams }: { searchParams: Promise<{ id?: string; t?: string; type?: string }> }) {
  const sp = await searchParams;
  const id = (sp.id ?? '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase().slice(0, 30), t = (sp.t ?? '').slice(0, 600);
  const type = sp.type === 'quote' ? 'quote' : sp.type === 'booking' ? 'booking' : null;
  if (!type || !id || !(await canPay(id, t))) notFound();
  const m = await bookingMoney(id); if (!m) notFound();
  const { booking: b, cfg } = m;
  const [issuer, q] = await Promise.all([getIssuer(), type === 'quote' ? ensureQuoteNo(id) : Promise.resolve(null)]);
  const [cp] = await db.select().from(packages).where(and(eq(packages.name, m.pkg), eq(packages.custom, true))).limit(1);
  const grp = GROUPS.find((g) => g.pkgs.some((p) => p.name === m.pkg)),
    spkg = cp ? { label: cp.label || cp.name, time: cp.timeText, hours: cp.hoursText || undefined, bullets: cp.bullets ? cp.bullets.split('\n').filter(Boolean) : undefined } : grp?.pkgs.find((p) => p.name === m.pkg);
  const scope = [...(spkg?.bullets ?? []), ...(grp?.includes ?? [])];
  const extraTerms = (grp?.terms ?? []).filter((x) => !/มัดจำ|ชำระ|ค่าเดินทาง/.test(x));
  const paid = b.paidAmount, depositPaid = paid > 0, after = Math.max(0, b.totalPrice - (depositPaid ? paid : m.deposit));
  const status = b.status === 'cancelled' ? 'ยกเลิก' : m.remaining <= 0 ? 'ชำระครบแล้ว' : depositPaid ? 'ชำระแล้วบางส่วน' : m.pendingTotal > 0 ? 'แจ้งโอนแล้ว รอตรวจสอบสลิป' : 'รอมัดจำ (ลงคิวงาน)';
  const contact = [site.phone && `โทร: ${site.phone}`, site.line && `LINE: ${site.line}`].filter(Boolean).join(' | ');
  const title = type === 'quote' ? ['ใบเสนอราคา / ใบแจ้งยอดมัดจำ', 'Quotation / Deposit Invoice'] : ['ใบจอง / ใบยืนยันการจอง', 'Booking Confirmation'];
  const docNo = type === 'quote' ? q?.no ?? '' : b.id, docDate = type === 'quote' ? q?.date ?? todayTH() : b.createdAt.toISOString().slice(0, 10);
  const owner = b.hostName || b.customerName;
  const back = `/booking/pay?id=${id}${t ? `&t=${encodeURIComponent(t)}` : ''}`;
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-3"><Link href={back} className="btn btn-ghost">← กลับหน้าชำระเงิน</Link><a href={`/booking/doc/pdf?id=${id}&type=${type}${t ? `&t=${encodeURIComponent(t)}` : ''}`} className="btn btn-primary">ดาวน์โหลด PDF</a><PrintButton />
        <p className="text-xs text-muted">ดาวน์โหลดเป็นไฟล์ PDF เพื่อเก็บหรือส่งต่อ (หรือกดพิมพ์แล้วเลือกบันทึกเป็น PDF)</p></div>

      <article className="doc mx-auto w-full max-w-[210mm] bg-white p-6 text-[13px] leading-relaxed text-neutral-900 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3" style={{ borderColor: '#1d4a52' }}>
          <div><h1 className="text-xl font-extrabold tracking-wide" style={{ color: '#1d4a52' }}>{issuer.businessName}</h1>
            <p className="text-neutral-600">บริการถ่ายภาพมืออาชีพ • Professional Photography</p>
            {contact && <p>{contact}</p>}{issuer.email && <p>อีเมล: {issuer.email}</p>}{issuer.address && <p>{issuer.address}</p>}</div>
          <div className="text-right"><p className="text-lg font-extrabold" style={{ color: '#1d4a52' }}>{title[0]}</p><p className="text-xs text-neutral-600">{title[1]}</p>
            <p>เลขที่เอกสาร / No: <b>{docNo}</b></p><p>วันที่ / Date: <b>{thaiDate(docDate)}</b></p><p>สถานะ / Status: <b>{status}</b></p></div>
        </header>

        <section className="mt-4 space-y-1 rounded border border-neutral-300 p-3"><h2 className="docbar mb-1 font-bold">ข้อมูลเจ้าภาพและรายละเอียดงาน (CLIENT &amp; EVENT)</h2>
          <Row k="ผู้ว่าจ้าง / เจ้าภาพ" v={owner} />{b.hostName && b.hostName !== b.customerName && <Row k="ผู้ติดต่อ" v={b.customerName} />}
          <Row k="เบอร์โทร" v={b.customerPhone} /><Row k="ชื่องาน / วาระ" v={b.eventName} />
          <Row k="วันที่จัดงาน" v={thaiDate(b.eventDate, true)} /><Row k="เวลา / กำหนดการ" v={b.eventTime} /><Row k="สถานที่จัดงาน" v={b.venue} />
          <Row k="รหัสจอง" v={b.id} /></section>

        <table className="mt-4 w-full border-collapse border border-neutral-300 text-left">
          <thead><tr className="docbar"><th className="p-2 text-center">ลำดับ</th><th className="p-2">รายการบริการ (Description)</th><th className="hidden p-2 text-center sm:table-cell print:table-cell">จำนวน</th><th className="hidden p-2 text-center sm:table-cell print:table-cell">หน่วย</th><th className="hidden p-2 text-right sm:table-cell print:table-cell">ราคา/หน่วย</th><th className="p-2 text-right">จำนวนเงิน (บาท)</th></tr></thead>
          <tbody><tr className="align-top"><td className="p-2 text-center">1</td>
            <td className="p-2"><b>{m.pkg}</b>{spkg && <div className="text-neutral-700">{spkg.label} · {spkg.time}{spkg.hours ? ` (${spkg.hours})` : ''}</div>}{b.eventName && <div className="text-neutral-700">{b.eventName}</div>}
              {spkg?.bullets && <ul className="mt-1 list-disc pl-4 text-neutral-700">{spkg.bullets.map((x) => <li key={x}>{x}</li>)}</ul>}</td>
            <td className="hidden p-2 text-center sm:table-cell print:table-cell">1</td><td className="hidden p-2 text-center sm:table-cell print:table-cell">แพ็กเกจ</td><td className="hidden p-2 text-right sm:table-cell print:table-cell">{money(b.totalPrice)}</td><td className="p-2 text-right font-bold">{money(b.totalPrice)}</td></tr></tbody>
        </table>
        <div className="border border-t-0 border-neutral-300">
          <div className="flex justify-between gap-3 p-2 font-bold"><span>รวมเป็นเงินทั้งสิ้น (Total):</span><span>{money(b.totalPrice)}</span></div>
          {depositPaid
            ? <div className="flex justify-between gap-3 p-2 font-bold"><span>{paid === m.deposit ? 'หักเงินมัดจำเพื่อล็อกคิวงาน (Deposit Paid):' : 'หักยอดที่ชำระและยืนยันแล้ว (Paid):'}</span><span>-{money(paid)}</span></div>
            : <div className="flex justify-between gap-3 p-2 font-bold"><span>มัดจำเพื่อล็อกคิวงาน (Deposit Due):</span><span>{money(m.deposit)}</span></div>}
          {m.pendingTotal > 0 && <div className="flex justify-between gap-3 p-2"><span>แจ้งโอนแล้ว รอตรวจสอบสลิป (Reported, pending):</span><span>{money(m.pendingTotal)}</span></div>}
          <div className="docbar flex justify-between gap-3 p-2 font-bold"><span>{depositPaid ? 'ยอดคงเหลือชำระในวันงาน (Remaining Balance):' : 'ยอดคงเหลือหลังชำระมัดจำ (Balance after deposit):'}</span><span>{money(after)}</span></div>
          <p className="p-2 text-center italic">ยอดคงเหลือ (ตัวอักษร): {bahtText(after)}</p>
          {m.pendingTotal > 0 && <p className="px-2 pb-2 text-center text-xs text-neutral-600">* ยอดคงเหลือคำนวณจากยอดที่ทีมงานยืนยันแล้วเท่านั้น และจะปรับเมื่อตรวจสอบสลิปที่แจ้งโอนเรียบร้อย</p>}
        </div>

        {type === 'quote' && scope.length > 0 && (
          <section className="mt-4 rounded border border-neutral-300 p-3"><h2 className="docbar mb-1 font-bold">ขอบเขตงานและการส่งมอบ (SCOPE OF WORK &amp; DELIVERABLES)</h2>
            <ol className="list-decimal space-y-0.5 pl-5">{scope.map((x) => <li key={x}>{x}</li>)}</ol></section>)}

        <section className="mt-4 rounded border border-neutral-300 p-3"><h2 className="docbar mb-1 font-bold">เงื่อนไขการชำระเงินและข้อตกลง (TERMS OF PAYMENT)</h2>
          <ol className="list-decimal space-y-0.5 pl-5">
            {depositPaid
              ? <li>ได้รับชำระและยืนยันแล้ว จำนวน {money(paid)} บาท (มัดจำเพื่อล็อกคิววันงาน {money(m.deposit)} บาท)</li>
              : <li>ชำระเงินมัดจำเพื่อล็อกคิววันงาน จำนวน {money(m.deposit)} บาท ณ วันที่ตกลงว่าจ้าง</li>}
            <li>ยอดคงเหลือ จำนวน {money(after)} บาท ชำระในวันงานหลังเสร็จสิ้นภารกิจ</li>
            {(cfg.banks.length > 0 || cfg.promptpayId) && <li>การชำระเงิน: {[...cfg.banks.map((a) => `โอนผ่านบัญชี${a.bank} เลขที่บัญชี ${a.number} ชื่อบัญชี ${a.name}`), cfg.promptpayId ? `พร้อมเพย์${cfg.promptpayName ? ` ชื่อบัญชี ${cfg.promptpayName}` : ''}` : ''].filter(Boolean).join(' หรือ ')}</li>}
            <li>กรุณาส่งหลักฐานการโอนเงิน (สลิป) ผ่านหน้าชำระเงินของการจองนี้{site.line ? ` หรือทาง LINE` : ''}{site.phone ? ` หรือโทร ${site.phone}` : ''} เพื่อยืนยันคิวงาน</li>
            {type === 'quote' && extraTerms.map((x) => <li key={x}>{x}</li>)}
          </ol></section>

        {type === 'quote' && (
          <section className="mt-6 grid grid-cols-2 gap-6 text-center text-xs">
            <div className="rounded border border-neutral-300 p-3"><p className="docbar font-bold">ผู้เสนอราคา ({issuer.businessName})</p><div className="h-14" /><p>ลงชื่อ .....................................................</p><p>( {issuer.signerName || '..............................................'} )</p><p>วันที่ ......./......./.......</p></div>
            <div className="rounded border border-neutral-300 p-3"><p className="docbar font-bold">ผู้อนุมัติจ้าง / เจ้าภาพ (ผู้ว่าจ้าง)</p><div className="h-14" /><p>ลงชื่อ .....................................................</p><p>( {owner} )</p><p>วันที่ ......./......./.......</p></div>
          </section>)}
        {type === 'booking' && <p className="mt-4 text-center text-xs text-neutral-600">เอกสารนี้ใช้เป็นหลักฐานการจองคิว สถานะการจอง: {STATUS_BOOKING[b.status]} · ออกโดยระบบ ณ วันที่ {thaiDate(todayTH())}</p>}
      </article>
    </div>
  );
}
