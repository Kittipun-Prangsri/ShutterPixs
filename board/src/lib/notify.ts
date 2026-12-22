import 'server-only';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { notifications, users } from '@/db/schema';

/** Create a notification. Skips if an identical unread one (same user/kind/href) already exists, so edits don't spam. */
export async function notify(userId: string, kind: string, message: string, href = '/') {
  const dup = await db.select({ id: notifications.id }).from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.kind, kind), eq(notifications.href, href), isNull(notifications.readAt))).limit(1);
  if (dup.length) return;
  await db.insert(notifications).values({ userId, kind, message: message.slice(0, 300), href });
}
export async function notifyAdmins(kind: string, message: string, href: string) {
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, 'admin'));
  await Promise.all(admins.map((a) => notify(a.id, kind, message, href)));
}
export async function unreadCount(userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return r?.n ?? 0;
}
