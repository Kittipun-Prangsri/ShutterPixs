import { redirect } from 'next/navigation';
import Link from 'next/link';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { notifications } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
export const metadata = { title: 'การแจ้งเตือน', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Notifications() {
  const me = await currentUser(); if (!me) redirect('/login');
  const rows = await db.select().from(notifications).where(eq(notifications.userId, me.id)).orderBy(desc(notifications.createdAt)).limit(50);
  // Mark as read after we have read them, so this view still shows which were new.
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-extrabold">การแจ้งเตือน</h1>
      <ul className="space-y-2">
        {rows.map((n) => (
          <li key={n.id}><Link href={n.href} className={`card block p-4 transition hover:border-brand ${n.readAt ? '' : 'border-brand'}`}>
            <p className="text-sm">{!n.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-brand2 align-middle" />}{n.message}</p>
            <p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}</p></Link></li>
        ))}
      </ul>
      {!rows.length && <p className="card p-8 text-center text-muted">ยังไม่มีการแจ้งเตือน</p>}
    </div>
  );
}
