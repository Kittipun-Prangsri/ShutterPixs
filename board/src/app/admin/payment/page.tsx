import { notFound } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { getIssuer, getPaymentConfig } from '@/lib/site-settings';
import { Form, Field } from '@/components/Form';
import { saveIssuer, savePaymentConfig } from '../../payment-actions';
export const metadata = { title: 'วิธีชำระเงิน', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPayment() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const [c, iss] = await Promise.all([getPaymentConfig(), getIssuer()]);
  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-extrabold">วิธีชำระเงิน</h1>
        <p className="text-sm text-muted">ข้อมูลนี้แสดงให้ลูกค้าเห็นหลังส่งคำขอจอง เก็บในฐานข้อมูล ไม่ถูกบันทึกในโค้ดหรือ git</p></header>
      <Form action={savePaymentConfig} submit="บันทึก" className="card space-y-5 p-5">
        <Field label="ยอดมัดจำเป็นจำนวนเงินคงที่ (บาท) เช่น 1,000 — ใส่ 0 หากต้องการใช้เป็นเปอร์เซ็นต์"><input name="depositFixed" type="number" min={0} max={1000000} step={1} defaultValue={c.depositFixed} className="input w-40" /></Field>
        <Field label="ยอดมัดจำ (% ของราคารวม ปัดขึ้นเป็นหลักร้อย — ใช้เมื่อไม่ได้ตั้งจำนวนเงินคงที่)"><input name="depositPercent" type="number" min={1} max={100} step={1} required defaultValue={c.depositPercent} className="input w-32" /></Field>
        <fieldset className="space-y-3"><legend className="font-bold">บัญชีธนาคาร (สูงสุด 3 บัญชี)</legend>
          {[1, 2, 3].map((i) => { const a = c.banks[i - 1]; return (
            <div key={i} className="grid gap-3 sm:grid-cols-3">
              <Field label={`ธนาคาร ${i}`}><input name={`bank${i}`} maxLength={40} defaultValue={a?.bank ?? ''} className="input" placeholder="เช่น ธ.กรุงเทพ" /></Field>
              <Field label="เลขบัญชี"><input name={`number${i}`} maxLength={30} inputMode="numeric" defaultValue={a?.number ?? ''} className="input" /></Field>
              <Field label="ชื่อบัญชี"><input name={`name${i}`} maxLength={80} defaultValue={a?.name ?? ''} className="input" /></Field>
            </div>); })}
          <p className="text-xs text-muted">เว้นว่างทั้งแถวเพื่อไม่ใช้</p></fieldset>
        <fieldset className="space-y-3"><legend className="font-bold">พร้อมเพย์ (QR ฝังยอดอัตโนมัติ)</legend>
          <Field label="เบอร์มือถือ 10 หลัก / เลขบัตรประชาชนหรือนิติบุคคล 13 หลัก / e-wallet 15 หลัก"><input name="promptpayId" inputMode="numeric" maxLength={20} defaultValue={c.promptpayId} className="input" autoComplete="off" /></Field>
          <Field label="ชื่อบัญชีที่แสดงให้ลูกค้าตรวจ"><input name="promptpayName" maxLength={80} defaultValue={c.promptpayName} className="input" /></Field>
          <p className="text-xs text-muted">เลขพร้อมเพย์จะถูกฝังอยู่ใน QR ที่ลูกค้าเห็น ลองสแกนด้วยแอปธนาคารของคุณเองทุกครั้งที่เปลี่ยนค่า เพื่อตรวจชื่อผู้รับและยอด</p></fieldset>
      </Form>
      <section aria-labelledby="iss-h" className="space-y-3">
        <h2 id="iss-h" className="text-lg font-bold">ข้อมูลหัวเอกสาร (ใบจอง / ใบเสนอราคา)</h2>
        <p className="text-sm text-muted">เบอร์โทรและ LINE ดึงจากค่าติดต่อของเว็บ (NEXT_PUBLIC_PHONE / NEXT_PUBLIC_LINE_URL) ส่วนด้านล่างเก็บในฐานข้อมูล</p>
        <Form action={saveIssuer} submit="บันทึกหัวเอกสาร" className="card space-y-4 p-5">
          <Field label="ชื่อธุรกิจที่พิมพ์บนเอกสาร"><input name="businessName" required maxLength={80} defaultValue={iss.businessName} className="input" /></Field>
          <Field label="อีเมล (ไม่บังคับ)"><input name="email" type="email" maxLength={80} defaultValue={iss.email} className="input" /></Field>
          <Field label="ที่อยู่ (ไม่บังคับ)"><input name="address" maxLength={200} defaultValue={iss.address} className="input" /></Field>
          <Field label="ชื่อผู้เสนอราคา / ผู้ลงนาม (พิมพ์ใต้ช่องลงชื่อ)"><input name="signerName" maxLength={80} defaultValue={iss.signerName} className="input" /></Field>
        </Form>
      </section>
    </div>
  );
}
