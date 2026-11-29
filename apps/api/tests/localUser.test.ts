import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Response } from 'express';
import { db } from '../db';
import { users } from '../db/schema';
import logger from '../lib/logger';
import { attachLocalUser, getLocalUser, loadLocalUser, type AuthRequest } from '../middleware/auth';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

beforeEach(async () => {
  vi.restoreAllMocks();
  await db.delete(users);
});

describe('loadLocalUser', () => {
  it('creates the local user when the users table is empty', async () => {
    const user = await loadLocalUser();

    const rows = await db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: user.id, firstName: 'Local', lastName: 'user', email: null });
    expect(user).toEqual({ id: rows[0].id, firstName: 'Local', lastName: 'user', email: '' });
  });

  it('reuses the existing user instead of creating another', async () => {
    const first = await loadLocalUser();
    const second = await loadLocalUser();

    expect(second.id).toBe(first.id);
    expect(await db.select().from(users)).toHaveLength(1);
  });

  it('uses the oldest user and warns when there is more than one', async () => {
    const warn = vi.spyOn(logger, 'warn');
    await db.insert(users).values({ firstName: 'Newer', createdAt: new Date('2025-06-01') });
    const [oldest] = await db
      .insert(users)
      .values({ firstName: 'Older', email: 'old@example.com', createdAt: new Date('2024-01-01') })
      .returning();

    const user = await loadLocalUser();

    expect(user).toMatchObject({ id: oldest.id, firstName: 'Older', email: 'old@example.com' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Found 2 users'));
  });
});

describe('attachLocalUser', () => {
  // getLocalUser caches per process, so this one test walks through the cache's life.
  it('retries after a failed lookup, then shares one lookup between concurrent requests', async () => {
    vi.spyOn(db, 'select').mockImplementationOnce(() => {
      throw new Error('database down');
    });
    await expect(getLocalUser()).rejects.toThrow('database down');

    const requests = [{} as AuthRequest, {} as AuthRequest];
    const next = vi.fn();
    await Promise.all(requests.map((req) => attachLocalUser(req, {} as Response, next)));

    expect(next).toHaveBeenCalledTimes(2);
    expect(requests[0].user).toMatchObject({ firstName: 'Local', lastName: 'user' });
    expect(requests[1].user).toEqual(requests[0].user);
    expect(await db.select().from(users)).toHaveLength(1);
  });
});
