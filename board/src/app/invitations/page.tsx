import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { invitations } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { thaiDate } from '@/lib/wedding';
import { THEMES, MAX_INVITATIONS } from '@/lib/invitations';
import { Form, Field } from '@/components/Form';
import { createInvitation } from '../invitation-actions';
export const metadata = { title: 'การ์ดเชิญออนไลน์' };
export const dynamic = 'force-dynamic';

export default async function Invitations() {
  const me = await currentUser(); if (!me) redirect('/login?next=/invitations');
  const list = await db.select().from(invitations).where(eq(invitations.ownerId, me.id)).orderBy(desc(invitations.createdAt));
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header><h1 className="text-3xl font-extrabold">การ์ดเชิญออนไลน์</h1><p className="text-muted">สร้างการ์ด แชร์ลิงก์ทาง LINE และให้แขกตอบรับได้ในหน้าเดียว (สูงสุด {MAX_INVITATIONS} ใบ)</p></header>
      {list.length > 0 && <ul className="space-y-2">{list.map((i) => <li key={i.id} className="card p-4"><Link href={`/invitations/${i.id}`} className="font-semibold hover:text-brand">{i.groom} &amp; {i.bride}</Link><span className="ml-2 text-sm text-muted">{thaiDate(i.eventDate)}</span></li>)}</ul>}
      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold">สร้างการ์ดใหม่</h2>
        <Form action={createInvitation} submit="สร้างการ์ด">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="เจ้าบ่าว"><input name="groom" required maxLength={60} className="input" /></Field><Field label="เจ้าสาว"><input name="bride" required maxLength={60} className="input" /></Field></div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="วันที่จัดงาน"><input name="eventDate" type="date" required className="input" /></Field><Field label="เวลา (ไม่บังคับ)"><input name="eventTime" type="time" className="input" /></Field></div>
          <Field label="สถานที่"><input name="venue" required maxLength={160} className="input" /></Field>
          <Field label="ลิงก์แผนที่ (Google Maps, ไม่บังคับ)"><input name="mapUrl" type="url" maxLength={500} className="input" /></Field>
          <Field label="ข้อความเพิ่มเติม (ไม่บังคับ)"><textarea name="message" maxLength={600} rows={3} className="input" /></Field>
          <Field label="ธีมสี"><select name="theme" className="input">{THEMES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        </Form>
      </section>
    </div>
  );
}
