try { process.loadEnvFile('.env.local'); } catch {}
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { migrate as migrateLite } from 'drizzle-orm/pglite/migrator';
import { sql } from 'drizzle-orm';
import { getDb } from '../src/db';

async function main() {
  const { db, kind } = getDb();
  // Isolate everything (including drizzle's bookkeeping table) in the "board" schema.
  await db.execute(sql`CREATE SCHEMA IF NOT EXISTS board`);
  const opts = { migrationsFolder: './drizzle', migrationsSchema: 'board', migrationsTable: '__migrations' };
  await (kind === 'pg' ? migratePg(db, opts) : migrateLite(db as never, opts));
  console.log(`[db] migrations applied (${kind})`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
