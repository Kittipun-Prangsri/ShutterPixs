import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/images';
import { Form, Field } from '@/components/Form';
import { uploadImages } from '../../actions';
export const metadata = { title: 'อัปโหลดรูป' };

export default async function Upload() {
  if (!(await currentUser())) redirect('/login');
  return (
    <div className="card mx-auto max-w-xl p-8">
      <h1 className="mb-1 text-2xl font-extrabold">อัปโหลดรูป</h1>
      <p className="mb-6 text-sm text-muted">JPG / PNG / WebP / HEIC · ไม่เกิน 15MB ต่อรูป · ครั้งละไม่เกิน 12 รูป · ระบบจะลบข้อมูลตำแหน่ง (EXIF) ออกให้อัตโนมัติ</p>
      <Form action={uploadImages} submit="อัปโหลด">
        <Field label="หมวดหมู่"><select name="category" required className="input">{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="รูปภาพ"><input name="files" type="file" multiple required accept="image/jpeg,image/png,image/webp,image/heic,image/avif" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:font-semibold file:text-white" /></Field>
        <Field label="คำบรรยาย (ไม่บังคับ)"><input name="caption" maxLength={200} className="input" /></Field>
      </Form>
    </div>
  );
}
