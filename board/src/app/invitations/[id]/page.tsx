import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { toId } from '@/lib/ids';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { invitations, invitationRsvps } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { thaiDate } from '@/lib/wedding';
import { ShareButtons } from '@/components/ShareButtons';
import { toggleRsvp, deleteInvitation } from '../../invitation-actions';
export const metadata = { title: 'จัดการการ์ดเชิญ', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Manage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser(); if (!me) redirect('/login?next=/invitations');
  const id = toId((await params).id); if (!id) notFound();
  const [inv] = await db.select().from(invitations).where(and(eq(invitations.id, id), eq(invitations.ownerId, me.id))).limit(1);
  if (!inv) notFound();
  const rsvps = await db.select().from(invitationRsvps).where(eq(invitationRsvps.invitationId, id)).orderBy(desc(invitationRsvps.createdAt));
  const yes = rsvps.filter((r) => r.attending); const total = yes.reduce((s, r) => s + r.guests, 0);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header><h1 className="text-2xl font-extrabold">{inv.groom} &amp; {inv.bride}</h1><p className="text-muted">{thaiDate(inv.eventDate)} · {inv.venue}</p></header>
      <section className="card space-y-3 p-5"><h2 className="font-bold">แชร์การ์ด</h2><ShareButtons path={`/i/${inv.slug}`} title={`ขอเรียนเชิญร่วมงานแต่ง ${inv.groom} & ${inv.bride}`} />
        <p className="text-xs text-muted">ใครมีลิงก์ก็เปิดดูและตอบรับได้ ลิงก์เดายาก และการ์ดไม่ถูกเก็บใน Google</p></section>
      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="font-bold">การตอบรับ</h2><span className="text-sm text-muted">ไป {yes.length} ราย · รวม {total} ท่าน · ไม่ไป {rsvps.length - yes.length}</span>
          <form action={toggleRsvp.bind(null, id)} className="ml-auto"><button className="btn btn-ghost !py-1.5 text-sm">{inv.rsvpOpen ? 'ปิดรับตอบรับ' : 'เปิดรับตอบรับ'}</button></form></div>
        {rsvps.length ? <ul className="divide-y divide-line text-sm">{rsvps.map((r) => <li key={r.id} className="py-2"><b>{r.name}</b> — {r.attending ? `ไป ${r.guests} ท่าน` : 'ไม่สะดวก'}{r.note && <span className="text-muted"> · {r.note}</span>}</li>)}</ul> : <p className="text-sm text-muted">ยังไม่มีผู้ตอบรับ</p>}
      </section>
      <div className="flex gap-4 text-sm"><Link href={`/invitations/${id}/edit`} className="font-semibold text-brand underline">แก้ไขการ์ด</Link><form action={deleteInvitation.bind(null, id)}><button className="text-red-500 underline">ลบการ์ดนี้</button></form></div>
    </div>
  );
}
