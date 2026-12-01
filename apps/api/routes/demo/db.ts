/**
 * Keeps the read-only demo current: moves every date the demo user's rows hold forward
 * by whole days, so the latest activity the seed wrote is always today. The dashboard
 * then reads the same every day (streak, last 7 days, goal deadlines, notifications).
 * Run nightly by Vercel Cron (GET /demo/refresh-dates, ./route.ts) or by hand
 * (pnpm --filter @notetube/api demo:dates).
 */
import { sql, type SQL } from 'drizzle-orm';
import { getTableConfig, type PgColumn, type PgTable } from 'drizzle-orm/pg-core';
import { db } from '../../db';
import {
  breakdowns, categories, collections, generationTasks, goalVideos, goals, messages, notes, notifications, quiz, readings,
  roadmapResources, roadmapTopics, roadmaps, timestampNotes, userRecommendations, users, videos,
} from '../../db/schema';
import { DEMO_USER_ID } from '../../demo/content';

const demoVideoIds = sql`(SELECT ${videos.id} FROM ${videos} WHERE ${videos.userId} = ${DEMO_USER_ID})`;
const demoGoalIds = sql`(SELECT ${goals.id} FROM ${goals} WHERE ${goals.userId} = ${DEMO_USER_ID})`;
const demoRoadmapIds = sql`(SELECT ${roadmaps.id} FROM ${roadmaps} WHERE ${roadmaps.userId} = ${DEMO_USER_ID})`;
const demoTopicIds = sql`(SELECT ${roadmapTopics.id} FROM ${roadmapTopics} WHERE ${roadmapTopics.roadmapId} IN ${demoRoadmapIds})`;

/**
 * Every date and timestamp column in the schema, and which rows of each table are the
 * demo user's. tests/demoDates.test.ts fails if a date column in db/schema.ts is missing.
 * users comes first: shifting it is how a run claims the shift (see shiftStatement).
 */
export const DEMO_DATE_COLUMNS: { table: PgTable; columns: PgColumn[]; demoRows: SQL }[] = [
  { table: users, columns: [users.createdAt, users.updatedAt], demoRows: sql`${users.id} = ${DEMO_USER_ID}` },
  { table: categories, columns: [categories.createdAt, categories.updatedAt], demoRows: sql`${categories.userId} = ${DEMO_USER_ID}` },
  {
    table: collections,
    columns: [collections.lastActivity, collections.createdAt, collections.updatedAt],
    demoRows: sql`${collections.userId} = ${DEMO_USER_ID}`,
  },
  { table: videos, columns: [videos.createdAt, videos.updatedAt, videos.completedAt], demoRows: sql`${videos.userId} = ${DEMO_USER_ID}` },
  {
    table: generationTasks,
    columns: [generationTasks.createdAt, generationTasks.updatedAt],
    demoRows: sql`${generationTasks.userId} = ${DEMO_USER_ID}`,
  },
  { table: breakdowns, columns: [breakdowns.createdAt, breakdowns.updatedAt], demoRows: sql`${breakdowns.userId} = ${DEMO_USER_ID}` },
  { table: readings, columns: [readings.createdAt, readings.updatedAt], demoRows: sql`${readings.userId} = ${DEMO_USER_ID}` },
  { table: quiz, columns: [quiz.createdAt, quiz.updatedAt], demoRows: sql`${quiz.userId} = ${DEMO_USER_ID}` },
  { table: notes, columns: [notes.createdAt, notes.updatedAt], demoRows: sql`${notes.userId} = ${DEMO_USER_ID}` },
  {
    table: timestampNotes,
    columns: [timestampNotes.createdAt, timestampNotes.updatedAt],
    demoRows: sql`${timestampNotes.userId} = ${DEMO_USER_ID}`,
  },
  { table: messages, columns: [messages.createdAt], demoRows: sql`${messages.videoId} IN ${demoVideoIds}` },
  { table: goals, columns: [goals.targetDate, goals.createdAt, goals.updatedAt], demoRows: sql`${goals.userId} = ${DEMO_USER_ID}` },
  { table: goalVideos, columns: [goalVideos.addedAt], demoRows: sql`${goalVideos.goalId} IN ${demoGoalIds}` },
  { table: roadmaps, columns: [roadmaps.createdAt, roadmaps.updatedAt], demoRows: sql`${roadmaps.userId} = ${DEMO_USER_ID}` },
  {
    table: roadmapTopics,
    columns: [roadmapTopics.completedAt, roadmapTopics.createdAt, roadmapTopics.updatedAt],
    demoRows: sql`${roadmapTopics.roadmapId} IN ${demoRoadmapIds}`,
  },
  {
    table: roadmapResources,
    columns: [roadmapResources.completedAt, roadmapResources.createdAt, roadmapResources.updatedAt],
    demoRows: sql`${roadmapResources.topicId} IN ${demoTopicIds}`,
  },
  { table: notifications, columns: [notifications.createdAt], demoRows: sql`${notifications.userId} = ${DEMO_USER_ID}` },
  {
    table: userRecommendations,
    columns: [userRecommendations.createdAt],
    demoRows: sql`${userRecommendations.userId} = ${DEMO_USER_ID}`,
  },
];

export interface DateShift {
  /** Days every date moved: 0 when they were already current (or another run just moved them). */
  days: number;
  /** The database's date (UTC on Neon and in docker), which the dashboard counts days by. */
  today: string;
  /** Rows moved, per table. */
  rows: Record<string, number>;
}

/** `column + days`, the days read from a CTE: plain days for a date column, an interval for a timestamp. */
function moved(column: PgColumn, from: 'shift' | 'claim'): SQL {
  const days = sql.raw(`${from}.days`);
  const isDate = column.columnType === 'PgDate' || column.columnType === 'PgDateString';
  return isDate ? sql`${column} + ${days}` : sql`${column} + make_interval(days => ${days})`;
}

/**
 * One statement, so the shift is all or nothing on every driver (Neon's HTTP driver has no
 * interactive transactions): a CTE works out the days, `claim` moves the demo user's dates
 * and returns them, and one CTE per table moves that table's dates by the claimed days.
 *
 * Claiming is a compare-and-swap on users.updated_at: Vercel Cron can deliver a run twice
 * or run two at once, and a second statement that started before the first committed sees
 * the user row changed under it, claims nothing, and so moves nothing.
 */
function shiftStatement(days: SQL, allowBackwards: boolean): SQL {
  const [user, ...rest] = DEMO_DATE_COLUMNS;
  const set = (columns: PgColumn[], from: 'shift' | 'claim') =>
    sql.join(columns.map((c) => sql`${sql.identifier(c.name)} = ${moved(c, from)}`), sql`, `);
  const cte = (i: number) => sql.identifier(`moved_${i}`);

  const claim = sql`claim AS (
    UPDATE ${user.table} SET ${set(user.columns, 'shift')}
    FROM shift
    WHERE ${user.demoRows}
      AND ${allowBackwards ? sql`shift.days <> 0` : sql`shift.days > 0`}
      AND ${users.updatedAt} IS NOT DISTINCT FROM shift.user_updated_at
    RETURNING shift.days
  )`;
  const updates = rest.map(
    ({ table, columns, demoRows }, i) =>
      sql`${cte(i)} AS (UPDATE ${table} SET ${set(columns, 'claim')} FROM claim WHERE ${demoRows} RETURNING 1)`
  );
  const counts = rest.map(({ table }, i) => sql`(SELECT COUNT(*) FROM ${cte(i)})::integer AS ${sql.identifier(getTableConfig(table).name)}`);

  return sql`WITH
    shift AS (
      SELECT ${days} AS days, (SELECT ${users.updatedAt} FROM ${users} WHERE ${user.demoRows}) AS user_updated_at
    ),
    ${claim},
    ${sql.join(updates, sql`,\n    `)}
    SELECT
      COALESCE((SELECT days FROM claim), 0)::integer AS days,
      CURRENT_DATE::text AS today,
      (SELECT COUNT(*) FROM claim)::integer AS users,
      ${sql.join(counts, sql`,\n      `)}`;
}

async function runShift(days: SQL, allowBackwards: boolean): Promise<DateShift> {
  const { rows } = await db.execute<Record<string, number | string>>(shiftStatement(days, allowBackwards));
  const { days: moved, today, ...counts } = rows[0];
  return { days: Number(moved), today: String(today), rows: Object.fromEntries(Object.entries(counts).map(([t, n]) => [t, Number(n)])) };
}

/**
 * Move the demo's dates forward so its latest activity (the demo user's last watched
 * video) is today. Whole days, so every date keeps its time of day and its UTC weekday
 * relative to today. Running it again the same day moves nothing; after a missed night
 * the next run moves two days; it never moves dates backwards.
 */
export function refreshDemoDates(): Promise<DateShift> {
  const daysSinceLastActivity = sql`CURRENT_DATE - (SELECT MAX(${videos.updatedAt})::date FROM ${videos} WHERE ${videos.userId} = ${DEMO_USER_ID})`;
  return runShift(daysSinceLastActivity, false);
}

/** Move the demo's dates back `days` days, as if that many nightly runs were missed. For tests and local checks. */
export function ageDemoDates(days: number): Promise<DateShift> {
  if (!Number.isInteger(days) || days <= 0) throw new Error(`days must be a positive whole number, got ${days}`);
  return runShift(sql`${-days}::integer`, true);
}
