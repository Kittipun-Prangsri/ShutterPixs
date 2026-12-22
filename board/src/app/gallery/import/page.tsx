import { redirect } from 'next/navigation';
import { eq, desc } from 'drizzle-orm';
import { db } from '@/db';
import { albums } from '@/db/schema';
import { AlbumPicker } from '@/components/AlbumPicker';
import { currentUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/images';
import { MAX_IMPORT } from '@/lib/gphotos';
import { Form, Field } from '@/components/Form';
import { importAlbum } from '../../actions';
export const metadata = { title: 'นำเข้าจาก Google Photos' };

export default async function ImportAlbum() {
  const me = await currentUser();
  if (!me) redirect('/login');
  const mine = await db.select({ id: albums.id, title: albums.title }).from(albums).where(eq(albums.userId, me.id)).orderBy(desc(albums.createdAt));
  return (
    <div className="card mx-auto max-w-xl p-8">
      <h1 className="mb-1 text-2xl font-extrabold">นำเข้าจาก Google Photos</h1>
      <p className="mb-6 text-sm text-muted">วางลิงก์อัลบั้มที่แชร์แบบ &quot;ทุกคนที่มีลิงก์&quot; ระบบจะแสดงรูปจาก Google โดยตรง ไม่ดาวน์โหลดหรือเก็บไฟล์รูปบนเซิร์ฟเวอร์เรา นำเข้าได้สูงสุด {MAX_IMPORT} รูปต่อครั้ง ถ้าเจ้าของเลิกแชร์อัลบั้มหรือลบรูป รูปจะหายจากแกลเลอรีด้วย</p>
      <Form action={importAlbum} submit="นำเข้ารูป">
        <AlbumPicker mine={mine} />
        <Field label="ลิงก์อัลบั้ม Google Photos"><input name="url" type="url" required placeholder="https://photos.app.goo.gl/…" className="input" /></Field>
        <Field label="หมวดหมู่ (ใช้เมื่อสร้างอัลบั้มใหม่)"><select name="category" required className="input">{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="คำบรรยาย (ไม่บังคับ)"><input name="caption" maxLength={200} className="input" /></Field>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="rights" required className="mt-1" />ฉันเป็นเจ้าของรูปเหล่านี้หรือได้รับอนุญาตให้เผยแพร่ และผู้ที่อยู่ในภาพไม่ขัดข้อง</label>
      </Form>
    </div>
  );
}
