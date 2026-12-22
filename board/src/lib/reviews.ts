import 'server-only';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, packages, reviews, users } from '@/db/schema';

/** Approved reviews only — the one public entry point, so unapproved text can never leak into a page. */
export async function approvedReviews(limit = 3) {
  return db.select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, name: users.displayName, pkg: packages.name })
    .from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(bookings, eq(bookings.id, reviews.bookingId)).innerJoin(packages, eq(packages.id, bookings.packageId))
    .where(eq(reviews.status, 'approved')).orderBy(desc(reviews.createdAt)).limit(limit);
}
export async function reviewStats() {
  const [r] = await db.select({ n: sql<number>`count(*)::int`, avg: sql<number>`coalesce(avg(${reviews.rating}), 0)::float` }).from(reviews).where(eq(reviews.status, 'approved'));
  return { count: r.n, avg: Math.round(r.avg * 10) / 10 };
}
