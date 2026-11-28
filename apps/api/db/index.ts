import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

// Neon's HTTP driver in production (serverless-friendly); plain node-postgres
// for local docker-compose and CI. The app uses no interactive transactions,
// so both drivers behave the same for every query in this codebase.
const isNeon = new URL(url).hostname.endsWith('.neon.tech');

export const db = isNeon
  ? drizzleNeon(neon(url), { schema })
  : (drizzlePg(new Pool({ connectionString: url }), { schema }) as unknown as NeonHttpDatabase<typeof schema>);
