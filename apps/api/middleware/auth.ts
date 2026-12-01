import { Request, Response, NextFunction } from 'express';
import { asc, sql } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';
import logger from '../lib/logger';
import { isDemoMode } from '../lib/demoMode';

/**
 * Notetube is a single-user, self-hosted app: there are no accounts and no
 * sign-in. Every row still carries a user_id, so this middleware attaches the
 * one local user to every request as req.user, and auth could be added back
 * later without touching the route handlers.
 */
export interface LocalUser {
  id: string; // Internal UUID
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export interface AuthRequest extends Request {
  user?: LocalUser;
}

/**
 * Return the local user: the oldest row in users, created on first run when
 * the table is empty (except in demo mode, which never writes). Warns if more
 * than one user exists (e.g. a database carried over from the multi-user version).
 */
export async function loadLocalUser(): Promise<LocalUser> {
  const columns = {
    id: users.id,
    email: users.email,
    firstName: users.firstName,
    lastName: users.lastName,
  };

  const [oldest] = await db.select(columns).from(users).orderBy(asc(users.createdAt), asc(users.id)).limit(1);

  if (!oldest) {
    // The demo is read-only: its user comes from the seed, never from a request.
    if (isDemoMode()) throw new Error('The database has no user. In demo mode, fill it first with pnpm demo:seed');
    const [created] = await db
      .insert(users)
      .values({ firstName: 'Local', lastName: 'user', email: null })
      .returning(columns);
    logger.info(`Created the local user (${created.id})`);
    return { ...created, email: created.email ?? '' };
  }

  const [{ count }] = await db.select({ count: sql<number>`COUNT(*)::integer` }).from(users);
  if (count > 1) {
    logger.warn(`Found ${count} users; using the oldest (${oldest.id}) as the local user`);
  }

  return { ...oldest, email: oldest.email ?? '' };
}

let localUser: Promise<LocalUser> | undefined;

/**
 * The local user, loaded once per process. Concurrent first calls share one
 * lookup, so they can't create two users. A failed lookup (database down) is
 * not cached, so the next call retries.
 */
export function getLocalUser(): Promise<LocalUser> {
  localUser ??= loadLocalUser().catch((error) => {
    localUser = undefined;
    throw error;
  });
  return localUser;
}

/** Express middleware: attach the local user to the request. */
export async function attachLocalUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    req.user = await getLocalUser();
    next();
  } catch (error) {
    logger.error('Could not load the local user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
