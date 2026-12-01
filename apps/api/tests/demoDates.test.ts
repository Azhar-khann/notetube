import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { eq, is, sql } from 'drizzle-orm';
import { PgTable, getTableConfig, type PgColumn } from 'drizzle-orm/pg-core';
import { db } from '../db';
import * as schema from '../db/schema';
import { goals, notifications, videos } from '../db/schema';
import { DEMO_GOALS, DEMO_USER_ID } from '../demo/content';
import { seedDemoDatabase } from '../demo/database';
import { attachLocalUser } from '../middleware/auth';
import { demoModeGuard, isAllowedInDemo } from '../middleware/demoMode';
import { DEMO_DATE_COLUMNS, ageDemoDates, refreshDemoDates } from '../routes/demo/db';
import { refreshDemoDatesRoute } from '../routes/demo/route';
import userRouter from '../routes/user/route';
import categoriesRouter from '../routes/categories/routes';
import collectionsRouter from '../routes/collections/route';
import goalsRouter from '../routes/goals/routes';
import notificationsRouter from '../routes/notifications/routes';
import roadmapRouter from '../routes/roadmap/routes';
import { allSources, clearDatabase, generated } from './helpers/demoFixtures';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

// The real routers, mounted as in index.ts (the refresh route before the demo guard), on a throwaway port.
const app = express();
app.get('/demo/refresh-dates', refreshDemoDatesRoute);
app.use(demoModeGuard);
app.use(attachLocalUser as any);
app.use(express.json());
app.use('/user', userRouter);
app.use('/categories', categoriesRouter);
app.use('/collections', collectionsRouter);
app.use('/goals', goalsRouter);
app.use('/notifications', notificationsRouter);
app.use('/roadmaps', roadmapRouter);

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

beforeAll(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());
beforeEach(async () => {
  await clearDatabase();
  vi.stubEnv('DEMO_MODE', 'true');
});
afterEach(() => vi.unstubAllEnvs());

async function request(method: string, path: string, headers: Record<string, string> = {}) {
  const res = await fetch(`${baseUrl}${path}`, { method, headers });
  return { status: res.status, body: await res.json().catch(() => null) };
}

/** Everything the dashboard, library, goals, notifications and roadmap pages read. */
async function readPages() {
  const [roadmap] = (await request('GET', '/roadmaps')).body;
  const current = (await request('GET', '/user/collections/current')).body;
  const paths = [
    '/user', '/user/stats', '/user/collections/current', '/user/weekly-activity', '/user/knowledge-structure',
    '/user/monthly-learning-hours', '/user/recommendations', '/notifications', '/goals', '/goals/categories-with-videos',
    '/categories', '/roadmaps', `/roadmaps/${roadmap.id}`, `/collections/${current.id}`,
  ];
  const pages: Record<string, unknown> = {};
  for (const path of paths) {
    const res = await request('GET', path);
    expect(res.status, path).toBe(200);
    pages[path] = res.body;
  }
  return pages as Record<string, any>;
}

/** Every date column of every demo row, by table, in id order. */
async function readDates(): Promise<Record<string, Record<string, unknown>[]>> {
  const dates: Record<string, Record<string, unknown>[]> = {};
  for (const { table, columns } of DEMO_DATE_COLUMNS) {
    const id = getTableConfig(table).columns.find((c) => c.name === 'id')!;
    const fields = Object.fromEntries([['id', id], ...columns.map((c): [string, PgColumn] => [c.name, c])]);
    dates[getTableConfig(table).name] = await db.select(fields).from(table).orderBy(id);
  }
  return dates;
}

const DAY = 86_400_000;
const toMs = (value: unknown) => (value instanceof Date ? value.getTime() : Date.parse(`${value}T00:00:00Z`));

/** Every date in `after` is its row's date in `before` plus exactly `days` days (nulls stay null). */
function expectMovedBy(before: Record<string, Record<string, unknown>[]>, after: Record<string, Record<string, unknown>[]>, days: number) {
  let checked = 0;
  for (const [table, rows] of Object.entries(before)) {
    expect(after[table].map((r) => r.id), table).toEqual(rows.map((r) => r.id));
    rows.forEach((row, i) => {
      for (const [column, value] of Object.entries(row)) {
        if (column === 'id') continue;
        const moved = after[table][i][column];
        if (value === null) {
          expect(moved, `${table}.${column}`).toBeNull();
        } else {
          expect(toMs(moved) - toMs(value), `${table}.${column}`).toBe(days * DAY);
          checked++;
        }
      }
    });
  }
  expect(checked).toBeGreaterThan(300); // the seed writes a few hundred dates
}

const dueInThreeDays = DEMO_GOALS.find((g) => g.dueInDays === 3)!;
async function daysUntilDeadline(): Promise<number> {
  const [row] = await db
    .select({ days: sql<number>`${goals.targetDate} - CURRENT_DATE` })
    .from(goals)
    .where(eq(goals.title, dueInThreeDays.title));
  return row.days;
}

describe('demo date columns', () => {
  it('covers every date and timestamp column in the schema', () => {
    const dateTypes = ['PgTimestamp', 'PgTimestampString', 'PgDate', 'PgDateString'];
    const inSchema = (Object.values(schema) as unknown[])
      .filter((value): value is PgTable => is(value, PgTable))
      .flatMap((table) => {
        const { name, columns } = getTableConfig(table);
        return columns.filter((c) => dateTypes.includes(c.columnType)).map((c) => `${name}.${c.name}`);
      });
    const covered = DEMO_DATE_COLUMNS.flatMap(({ table, columns }) => {
      const config = getTableConfig(table);
      for (const c of columns) expect(config.columns, `${config.name}.${c.name}`).toContain(c);
      return columns.map((c) => `${config.name}.${c.name}`);
    });

    expect(covered.sort()).toEqual(inSchema.sort());
  });
});

describe('refreshing the demo dates', () => {
  it.each([1, 3])('moves every date forward exactly %i day(s) after that many missed nights, and the pages read as seeded', async (missed) => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    const seeded = { pages: await readPages(), dates: await readDates() };
    expect(seeded.pages['/user'].streak).toBe(6);
    expect(await daysUntilDeadline()).toBe(3);
    expect(seeded.pages['/notifications'].map((n: { type: string }) => n.type).sort()).toEqual(['goal_completed', 'goal_deadline']);

    // As if `missed` nightly runs didn't happen: the data is that many days old.
    expect((await ageDemoDates(missed)).days).toBe(-missed);
    const aged = await readDates();
    expectMovedBy(seeded.dates, aged, -missed);
    const agedPages = await readPages();
    expect(agedPages['/user/weekly-activity']).not.toEqual(seeded.pages['/user/weekly-activity']);
    expect(await daysUntilDeadline()).toBe(3 - missed);
    if (missed > 1) expect(agedPages['/user'].streak).toBe(0);

    const shift = await refreshDemoDates();

    expect(shift.days).toBe(missed);
    expect(shift.today).toBe(new Date().toISOString().slice(0, 10));
    expect(shift.rows).toMatchObject({ users: 1, videos: 15, messages: 90, goals: 5, notifications: 2, user_recommendations: 1, roadmap_resources: 5 });
    expectMovedBy(aged, await readDates(), missed);
    expect(await readDates()).toEqual(seeded.dates);
    expect(await readPages()).toEqual(seeded.pages);
  });

  it('changes nothing when run again the same day', async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    await ageDemoDates(2);
    expect((await refreshDemoDates()).days).toBe(2);
    const once = await readDates();

    const again = await refreshDemoDates();

    expect(again.days).toBe(0);
    expect(Object.values(again.rows).every((n) => n === 0)).toBe(true);
    expect(await readDates()).toEqual(once);
  });

  it('never moves dates backwards', async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    await db.execute(sql`UPDATE ${videos} SET updated_at = updated_at + interval '2 days' WHERE ${videos.userId} = ${DEMO_USER_ID}`);
    const before = await readDates();

    expect((await refreshDemoDates()).days).toBe(0);
    expect(await readDates()).toEqual(before);
  });

  it('does nothing on an empty database', async () => {
    const shift = await refreshDemoDates();

    expect(shift.days).toBe(0);
    expect(Object.values(shift.rows).every((n) => n === 0)).toBe(true);
  });
});

describe('GET /demo/refresh-dates', () => {
  const secret = 'test-cron-secret-0123456789abcdef';
  const bearer = { authorization: `Bearer ${secret}` };

  beforeEach(async () => {
    await seedDemoDatabase(allSources(), generated(), { reset: false });
    await ageDemoDates(1);
  });

  it('moves the dates when called in demo mode with the cron secret', async () => {
    vi.stubEnv('CRON_SECRET', secret);

    const res = await request('GET', '/demo/refresh-dates', bearer);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ days: 1, rows: { videos: 15 } });
    expect((await request('GET', '/demo/refresh-dates', bearer)).body.days).toBe(0);
  });

  it('refuses a missing or wrong secret, and moves nothing', async () => {
    vi.stubEnv('CRON_SECRET', secret);
    const before = await readDates();

    const attempts: Record<string, string>[] = [{}, { authorization: 'Bearer wrong' }, { authorization: secret }, { authorization: `Bearer ${secret}x` }];
    for (const headers of attempts) {
      const res = await request('GET', '/demo/refresh-dates', headers);
      expect(res.status, JSON.stringify(headers)).toBe(401);
    }
    expect(await readDates()).toEqual(before);
  });

  it('refuses everything when CRON_SECRET is unset', async () => {
    vi.stubEnv('CRON_SECRET', '');

    for (const authorization of ['Bearer ', 'Bearer undefined', '']) {
      expect((await request('GET', '/demo/refresh-dates', { authorization })).status).toBe(401);
    }
  });

  it('refuses outside demo mode, even with the secret', async () => {
    vi.stubEnv('CRON_SECRET', secret);
    vi.stubEnv('DEMO_MODE', '');
    const before = await readDates();

    expect((await request('GET', '/demo/refresh-dates', bearer)).status).toBe(403);
    expect(await readDates()).toEqual(before);
  });

  it('is GET only, and stays outside the demo allowlist', async () => {
    vi.stubEnv('CRON_SECRET', secret);

    expect((await request('POST', '/demo/refresh-dates', bearer)).status).toBe(403);
    expect(isAllowedInDemo('GET', '/demo/refresh-dates')).toBe(false);
    expect(await db.select().from(notifications)).toHaveLength(2);
  });
});
