import { notFound } from 'next/navigation';
import { toId } from '@/lib/ids';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { images } from '@/db/schema';
import { Form, Field } from '@/components/Form';
import { reportImage } from '../../../report-actions';
import { REPORT_REASONS } from '@/lib/reports';
import { imgSrc } from '@/lib/imgsrc';
export const metadata = { title: 'แจ้งลบรูปภาพ', robots: { index: false } };

export default async function ReportImage({ params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  if (!id) notFound();
  const [img] = await db.select().from(images).where(eq(images.id, id)).limit(1);
  if (!img) notFound();
  return (
    <div className="card mx-auto max-w-lg p-8">
      <h1 className="mb-1 text-2xl font-extrabold">แจ้งลบรูปภาพ</h1>
      <p className="mb-4 text-sm text-muted">หากคุณอยู่ในภาพและไม่ต้องการให้เผยแพร่ หรือพบว่ารูปละเมิดสิทธิ์ แจ้งได้โดยไม่ต้องสมัครสมาชิก ผู้ดูแลจะตรวจสอบและลบหากเข้าข่าย</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imgSrc(img, 'thumb')} referrerPolicy="no-referrer" alt="รูปที่แจ้ง" className="mb-5 max-h-48 rounded-xl" />
      <Form action={reportImage} submit="ส่งรายงาน">
        <input type="hidden" name="imageId" value={id} />
        <Field label="เหตุผล"><select name="reason" required className="input">{Object.entries(REPORT_REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="รายละเอียดเพิ่มเติม"><textarea name="detail" rows={3} maxLength={1000} className="input" /></Field>
        <Field label="ช่องทางติดต่อกลับ (ไม่บังคับ — เห็นเฉพาะผู้ดูแล)"><input name="contact" maxLength={100} className="input" /></Field>
      </Form>
      <p className="mt-4 text-sm"><Link href={`/gallery/${id}`} className="text-brand underline">← กลับไปที่รูป</Link></p>
    </div>
  );
}
