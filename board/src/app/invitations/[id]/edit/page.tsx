import { notFound, redirect } from 'next/navigation';
import { toId } from '@/lib/ids';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { invitations } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { Form } from '@/components/Form';
import { InvitationFields } from '@/components/InvitationFields';
import { updateInvitation } from '../../../invitation-actions';
export const metadata = { title: 'แก้ไขการ์ดเชิญ', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser(); if (!me) redirect('/login?next=/invitations');
  const id = toId((await params).id); if (!id) notFound();
  const [inv] = await db.select().from(invitations).where(and(eq(invitations.id, id), eq(invitations.ownerId, me.id))).limit(1);
  if (!inv) notFound();
  return (
    <div className="card mx-auto max-w-2xl p-6">
      <h1 className="mb-1 text-2xl font-extrabold">แก้ไขการ์ดเชิญ</h1>
      <p className="mb-4 text-sm text-muted">ลิงก์เดิมที่ส่งไปแล้วยังใช้ได้ และแสดงข้อมูลที่แก้ไขทันที</p>
      <Form action={updateInvitation.bind(null, id)} submit="บันทึก"><InvitationFields v={inv} /></Form>
    </div>
  );
}
