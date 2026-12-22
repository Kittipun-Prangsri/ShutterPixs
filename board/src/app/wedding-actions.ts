'use server';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '@/db';
import { weddingPlans } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate';
import { sanitizePlan, type Plan } from '@/lib/wedding';

export type LoadResult = { status: 'ok'; plan: Plan | null; version: number } | { status: 'unauthorized' };
export type SaveResult =
  | { status: 'ok'; version: number }
  | { status: 'conflict'; plan: Plan; version: number }
  | { status: 'unauthorized' | 'invalid' | 'rate-limited' };

export async function loadWeddingPlan(): Promise<LoadResult> {
  const me = await currentUser(); if (!me) return { status: 'unauthorized' };
  const [row] = await db.select().from(weddingPlans).where(eq(weddingPlans.userId, me.id)).limit(1);
  return { status: 'ok', plan: row ? sanitizePlan(row.data) : null, version: row?.version ?? 0 };
}

/**
 * Optimistic concurrency: `baseVersion` is the server version the client last saw (0 = no row yet).
 * If the stored version differs (another device saved meanwhile) we return the server copy instead of overwriting.
 */
export async function saveWeddingPlan(input: unknown, baseVersion: number): Promise<SaveResult> {
  const me = await currentUser(); if (!me) return { status: 'unauthorized' };
  if (!rateLimit(`wplan:${me.id}`, 90, 60_000)) return { status: 'rate-limited' };
  if (!Number.isInteger(baseVersion) || baseVersion < 0) return { status: 'invalid' };
  const plan = sanitizePlan(input);                       // never persist the raw client payload
  if (JSON.stringify(plan).length > 60_000) return { status: 'invalid' };

  if (baseVersion === 0) {
    const ins = await db.insert(weddingPlans).values({ userId: me.id, data: plan, version: 1 }).onConflictDoNothing().returning({ v: weddingPlans.version });
    if (ins.length) return { status: 'ok', version: ins[0].v };
  } else {
    const upd = await db.update(weddingPlans).set({ data: plan, version: sql`${weddingPlans.version} + 1`, updatedAt: new Date() })
      .where(and(eq(weddingPlans.userId, me.id), eq(weddingPlans.version, baseVersion))).returning({ v: weddingPlans.version });
    if (upd.length) return { status: 'ok', version: upd[0].v };
  }
  const [cur] = await db.select().from(weddingPlans).where(eq(weddingPlans.userId, me.id)).limit(1);
  if (!cur) return { status: 'invalid' };
  return { status: 'conflict', plan: sanitizePlan(cur.data), version: cur.version };
}
