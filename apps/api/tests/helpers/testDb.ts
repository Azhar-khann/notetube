import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../../db/schema';

/**
 * In-process Postgres (PGlite) with every migration in db/migrations applied,
 * so database tests run without Docker. Use it to replace db/index.ts:
 *
 *   vi.mock('../db', async () => {
 *     const { createTestDb } = await import('./helpers/testDb');
 *     return { db: await createTestDb() };
 *   });
 */
export async function createTestDb() {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: path.join(__dirname, '../../db/migrations') });
  return db;
}
