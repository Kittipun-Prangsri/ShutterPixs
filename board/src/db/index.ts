import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleLite } from 'drizzle-orm/pglite';
import { Pool } from 'pg';
import { mkdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import * as schema from './schema';

export type DB = NodePgDatabase<typeof schema>;

const PLACEHOLDER = /^(\*+|<.*>|changeme|)$/i;

/** Returns a pg connection config, or null when no usable Postgres settings exist. */
export function pgConfig(): { connectionString: string } | { host: string; port: number; user: string; password: string; database: string } | null {
  const url = process.env.DATABASE_URL?.trim();
  if (url && /^postgres(ql)?:\/\//i.test(url) && !/<.*>/.test(url)) return { connectionString: url };
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  if (DB_HOST && DB_USER && DB_NAME && DB_PASSWORD !== undefined && !PLACEHOLDER.test(DB_PASSWORD.trim())) {
    return { host: DB_HOST, port: Number(DB_PORT || 5432), user: DB_USER, password: DB_PASSWORD, database: DB_NAME };
  }
  return null;
}

const g = globalThis as unknown as { __db?: { db: DB; kind: 'pg' | 'pglite' } };

export function getDb() {
  if (g.__db) return g.__db;
  const cfg = pgConfig();
  if (cfg) {
    const pool = new Pool({ ...cfg, max: 10, connectionTimeoutMillis: 8000 });
    g.__db = { db: drizzlePg(pool, { schema }), kind: 'pg' };
  } else {
    if (process.env.NODE_ENV === 'production') throw new Error('Postgres is not configured: set DATABASE_URL or DB_* in production');
    console.warn('[db] No usable Postgres config — using embedded PGlite in .data/pglite (dev only)');
    mkdirSync('./.data', { recursive: true });
    g.__db = { db: drizzleLite(new PGlite('./.data/pglite'), { schema }) as unknown as DB, kind: 'pglite' };
  }
  return g.__db;
}
export const db = new Proxy({} as DB, { get: (_, p) => (getDb().db as never)[p] });
