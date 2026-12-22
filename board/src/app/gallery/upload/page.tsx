import { redirect } from 'next/navigation';
import { eq, desc } from 'drizzle-orm';
import { db } from '@/db';
import { albums } from '@/db/schema';
import { AlbumPicker } from '@/components/AlbumPicker';
import { currentUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/images';
import { myOrganizer } from '@/lib/organizers';
import { Form, Field } from '@/components/Form';
import { uploadImages } from '../../actions';
export const metadata = { title: 'อัปโหลดรูป' };

export default async function Upload({ searchParams }: { searchParams: Promise<{ org?: string; album?: string }> }) {
  const me = await currentUser();
  if (!me) redirect('/login');
  const sp = await searchParams;
  const org = sp.org ? await myOrganizer(me.id) : null;
  const mine = org ? [] : await db.select({ id: albums.id, title: albums.title }).from(albums).where(eq(albums.userId, me.id)).orderBy(desc(albums.createdAt));
  const pre = mine.find((a) => a.id === Number(sp.album))?.id;
  return (
    <div className="card mx-auto max-w-xl p-8">
      <h1 className="mb-1 text-2xl font-extrabold">อัปโหลดรูป{org && ` · ${org.name}`}</h1>
      <p className="mb-6 text-sm text-muted">JPG / PNG / WebP / HEIC · ไม่เกิน 15MB ต่อรูป · ครั้งละไม่เกิน 12 รูป · ระบบจะลบข้อมูลตำแหน่ง (EXIF) ออกให้อัตโนมัติ</p>
      <p className="mb-6 rounded-xl bg-surface2 px-3 py-2 text-xs text-muted">💡 เคล็ดลับ: แกลเลอรีแสดงรูปในกรอบ 4:5 ส่วนรูปปกหน้าแรกใช้เฉพาะรูปแนวนอน — เว้นที่ว่างรอบตัวแบบไว้เล็กน้อยตอนถ่ายหรือครอปรูป เพื่อไม่ให้ศีรษะหรือขอบชุดถูกตัด</p>
      <p className="mb-6 text-xs text-muted">รูปจากสมาชิกจะแสดงในแกลเลอรีหลังทีมงานอนุมัติ ติดตามสถานะได้ที่ &quot;รูปของฉัน&quot;</p>
      <Form action={uploadImages} submit="อัปโหลด">
        {org && <input type="hidden" name="organizerId" value={org.id} />}
        {!org && <AlbumPicker mine={mine} selected={pre} />}
        <Field label={org ? "หมวดหมู่" : "หมวดหมู่ (ใช้เมื่อสร้างอัลบั้มใหม่)"}><select name="category" required className="input">{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="รูปภาพ"><input name="files" type="file" multiple required accept="image/jpeg,image/png,image/webp,image/heic,image/avif" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:font-semibold file:text-on-brand" /></Field>
        <Field label="คำบรรยาย (ไม่บังคับ)"><input name="caption" maxLength={200} className="input" /></Field>
      </Form>
    </div>
  );
}
