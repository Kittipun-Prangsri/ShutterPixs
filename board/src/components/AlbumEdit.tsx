'use client';
import { updateAlbum } from '@/app/actions';
import { Form, Field } from './Form';
export function AlbumEdit({ id, title, description }: { id: number; title: string; description: string }) {
  return (
    <details className="card p-4"><summary className="cursor-pointer text-sm font-semibold">แก้ไขชื่อ / คำอธิบายอัลบั้ม</summary>
      <div className="mt-3"><Form action={updateAlbum.bind(null, id)} submit="บันทึก">
        <Field label="ชื่ออัลบั้ม"><input name="title" required maxLength={80} defaultValue={title} className="input" /></Field>
        <Field label="คำอธิบาย (ไม่บังคับ)"><textarea name="description" rows={2} maxLength={300} defaultValue={description} className="input" /></Field>
      </Form></div></details>
  );
}
