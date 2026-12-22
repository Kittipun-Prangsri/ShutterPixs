import { redirect } from 'next/navigation';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { Form, Field } from '@/components/Form';
import { createThread } from '../actions';

export default async function NewThread({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  if (!(await currentUser())) redirect('/login');
  const cats = await db.select().from(categories).orderBy(categories.position);
  const sel = (await searchParams).category;
  return (
    <div className="card mx-auto max-w-2xl p-8">
      <h1 className="mb-6 text-2xl font-extrabold">ตั้งกระทู้ใหม่</h1>
      <Form action={createThread} submit="โพสต์กระทู้">
        <Field label="หมวดหมู่">
          <select name="categoryId" required defaultValue={sel} className="input">
            {cats.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
        </Field>
        <Field label="หัวข้อ"><input name="title" required minLength={5} maxLength={140} className="input" /></Field>
        <Field label="เนื้อหา (รองรับ Markdown)"><textarea name="body" required minLength={10} rows={10} className="input font-mono text-sm" /></Field>
      </Form>
    </div>
  );
}
