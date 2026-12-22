import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { invitations } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { thaiDate } from '@/lib/wedding';
import { MAX_INVITATIONS } from '@/lib/invitations';
import { Form } from '@/components/Form';
import { InvitationFields } from '@/components/InvitationFields';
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
          <InvitationFields />
        </Form>
      </section>
    </div>
  );
}
