/**
 * Writes the demo content to the database, but only into an empty database or one
 * that holds nothing except the demo data this seed wrote before.
 */
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { db } from '../db';
import {
  breakdowns, categories, collections, generationTasks, goalVideos, goals, messages, notes, notifications,
  quiz, readings, roadmapResources, roadmapTopics, roadmaps, timestampNotes, userRecommendations, users, videos,
} from '../db/schema';
import { createRoadmap } from '../routes/roadmap/db';
import { checkAndSendDeadlineReminders, checkAndSendGoalCompletionNotifications } from '../routes/notifications/db';
import {
  DEMO_CATEGORIES, DEMO_GOALS, DEMO_NOTES, DEMO_PROGRESS, DEMO_QUIZ_RESULTS, DEMO_TIMESTAMP_NOTES, DEMO_USER, DEMO_USER_ID, DEMO_VIDEO_IDS,
} from './content';
import { buildDemoRecommendations, buildDemoRoadmap, buildDemoVideoRows, buildNote, takeQuiz, type DemoVideoSource } from './build';
import type { CachedRecommendations, CachedRoadmap } from './generated';

/** Tables the seed writes. */
const SEEDED_TABLES: Record<string, PgTable> = {
  messages, quiz, readings, breakdowns, videos, collections, categories, users, notes,
  timestamp_notes: timestampNotes, goal_videos: goalVideos, goals, roadmap_resources: roadmapResources,
  roadmap_topics: roadmapTopics, roadmaps, notifications, user_recommendations: userRecommendations,
};

/** Tables the seed never writes: any row in them means someone has used this database. */
const OTHER_TABLES: Record<string, PgTable> = { generation_tasks: generationTasks };

export type DatabaseState = { kind: 'empty' } | { kind: 'demo' } | { kind: 'other'; reason: string };

async function countRows(table: PgTable): Promise<number> {
  const [{ count }] = await db.select({ count: sql<number>`COUNT(*)::integer` }).from(table);
  return count;
}

/**
 * 'empty' when no app table has a row; 'demo' when the only user is the demo user, every
 * video is a demo video, the goals and roadmap are the demo's, and no table the seed
 * doesn't write has rows; else 'other'.
 */
export async function inspectDatabase(): Promise<DatabaseState> {
  const counts = new Map<string, number>();
  for (const [name, table] of Object.entries({ ...SEEDED_TABLES, ...OTHER_TABLES })) {
    counts.set(name, await countRows(table));
  }
  if ([...counts.values()].every((n) => n === 0)) return { kind: 'empty' };

  for (const name of Object.keys(OTHER_TABLES)) {
    if (counts.get(name)! > 0) return { kind: 'other', reason: `${name} has ${counts.get(name)} rows, which the demo seed never writes` };
  }
  const userIds = (await db.select({ id: users.id }).from(users)).map((u) => u.id);
  if (userIds.some((id) => id !== DEMO_USER_ID)) {
    return { kind: 'other', reason: `users has ${userIds.length} rows and not all of them are the demo user` };
  }
  const videoRows = await db.select({ youtubeVideoId: videos.youtubeVideoId }).from(videos);
  if (videoRows.some((v) => !DEMO_VIDEO_IDS.includes(v.youtubeVideoId)) || videoRows.length > DEMO_VIDEO_IDS.length) {
    return { kind: 'other', reason: `videos holds videos that aren't part of the demo` };
  }
  const demoTitles = DEMO_GOALS.map((g) => g.title);
  const goalTitles = (await db.select({ title: goals.title }).from(goals)).map((g) => g.title);
  if (goalTitles.some((t) => !demoTitles.includes(t)) || goalTitles.length > DEMO_GOALS.length) {
    return { kind: 'other', reason: `goals holds goals that aren't part of the demo` };
  }
  if (counts.get('roadmaps')! > 1) return { kind: 'other', reason: `roadmaps holds roadmaps that aren't part of the demo` };
  return { kind: 'demo' };
}

/** Delete the demo user's rows. Only called after inspectDatabase() returned 'demo'. */
async function deleteDemoData(): Promise<void> {
  const demoVideos = db.select({ id: videos.id }).from(videos).where(eq(videos.userId, DEMO_USER_ID));
  const demoGoals = db.select({ id: goals.id }).from(goals).where(eq(goals.userId, DEMO_USER_ID));
  const demoRoadmaps = db.select({ id: roadmaps.id }).from(roadmaps).where(eq(roadmaps.userId, DEMO_USER_ID));
  const demoTopics = db.select({ id: roadmapTopics.id }).from(roadmapTopics).where(inArray(roadmapTopics.roadmapId, demoRoadmaps));
  await db.delete(userRecommendations).where(eq(userRecommendations.userId, DEMO_USER_ID));
  await db.delete(notifications).where(eq(notifications.userId, DEMO_USER_ID));
  await db.delete(roadmapResources).where(inArray(roadmapResources.topicId, demoTopics));
  await db.delete(roadmapTopics).where(inArray(roadmapTopics.roadmapId, demoRoadmaps));
  await db.delete(roadmaps).where(eq(roadmaps.userId, DEMO_USER_ID));
  await db.delete(goalVideos).where(inArray(goalVideos.goalId, demoGoals));
  await db.delete(goals).where(eq(goals.userId, DEMO_USER_ID));
  await db.delete(timestampNotes).where(eq(timestampNotes.userId, DEMO_USER_ID));
  await db.delete(notes).where(eq(notes.userId, DEMO_USER_ID));
  await db.delete(messages).where(inArray(messages.videoId, demoVideos));
  await db.delete(quiz).where(eq(quiz.userId, DEMO_USER_ID));
  await db.delete(readings).where(eq(readings.userId, DEMO_USER_ID));
  await db.delete(breakdowns).where(eq(breakdowns.userId, DEMO_USER_ID));
  await db.delete(videos).where(eq(videos.userId, DEMO_USER_ID));
  await db.delete(collections).where(eq(collections.userId, DEMO_USER_ID));
  await db.delete(categories).where(eq(categories.userId, DEMO_USER_ID)); // no ON DELETE CASCADE from users
  await db.delete(users).where(eq(users.id, DEMO_USER_ID));
}

type Dropped = { link: string; reason: string };

export interface SeedSummary {
  categories: number;
  collections: number;
  videos: number;
  quizQuestions: number;
  quizzesTaken: { youtubeId: string; correct: number; questions: number }[];
  readingsKept: number;
  readingsDropped: { youtubeId: string; url: string; reason: string }[];
  messages: number;
  goals: { total: number; achieved: number };
  roadmap: { title: string; topics: number; resources: number; resourcesDone: number; topicsDone: number; linksDropped: Dropped[] };
  recommendations: { kept: number; dropped: Dropped[] };
  progress: { completed: number; partlyWatched: number };
  notes: number;
  timestampNotes: number;
  notifications: number;
}

export class SeedRefused extends Error {}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * Times relative to when the seed runs. Days are UTC days, like the database's CURRENT_DATE
 * that the dashboard counts by, wherever the seed runs; the nightly date refresh
 * (routes/demo/db.ts) then keeps them current by moving them forward whole days.
 */
function clock(now = Date.now()) {
  const startOfToday = new Date(now).setUTCHours(0, 0, 0, 0);
  return {
    ago: (ms: number) => new Date(now - ms),
    // Activity days ago (earlier today for 0), but never before that day's midnight, so each
    // day's activity counts on that day even when the seed runs just after midnight.
    daysAgo: (days: number, minutes = 0) =>
      new Date(Math.max(now - days * DAY - (days === 0 ? 30 + minutes : minutes) * MINUTE, startOfToday - days * DAY + MINUTE)),
  };
}

/** 'YYYY-MM-DD' plus a number of days. */
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Write the demo content. Refuses a database that holds anything else, and one that
 * already holds the demo unless `reset` is set. There's no transaction (production
 * uses Neon's HTTP driver, which has none), so a half-finished run still counts as
 * demo data and `reset` clears it.
 */
export async function seedDemoDatabase(
  sources: Map<string, DemoVideoSource>,
  generated: { roadmap: CachedRoadmap; recommendations: CachedRecommendations },
  opts: { reset: boolean }
): Promise<SeedSummary> {
  const state = await inspectDatabase();
  if (state.kind === 'other') {
    throw new SeedRefused(`Refusing to write: this database isn't empty (${state.reason}). Point DATABASE_URL at an empty database.`);
  }
  if (state.kind === 'demo') {
    if (!opts.reset) throw new SeedRefused('This database already holds the demo data. Pass --reset to replace it.');
    await deleteDemoData();
  }

  const t = clock();
  // The demo user joined a week ago and added the videos the next day. Within each collection
  // the first video is the most recently updated of the untouched ones, so the library opens it.
  const joined = t.ago(7 * DAY);
  const added = (order: number) => new Date(joined.getTime() + DAY + order * MINUTE);
  const untouched = (order: number) => new Date(joined.getTime() + DAY + (60 - order) * MINUTE);
  const completedAt = new Map(
    DEMO_PROGRESS.completed.map((c, i) => [c.videoId, t.daysAgo(c.daysAgo, 60 + 45 * (i % 3))])
  );
  const partly = new Map(DEMO_PROGRESS.partlyWatched.map((p, i) => [p.videoId, { ...p, at: t.daysAgo(p.daysAgo, 15 * i) }]));

  const summary: SeedSummary = {
    categories: 0, collections: 0, videos: 0, quizQuestions: 0, quizzesTaken: [], readingsKept: 0, readingsDropped: [], messages: 0,
    goals: { total: 0, achieved: 0 },
    roadmap: { title: '', topics: 0, resources: 0, resourcesDone: 0, topicsDone: 0, linksDropped: [] },
    recommendations: { kept: 0, dropped: [] },
    progress: { completed: 0, partlyWatched: 0 },
    notes: 0, timestampNotes: 0, notifications: 0,
  };

  await db.insert(users).values({ id: DEMO_USER_ID, ...DEMO_USER, email: null, createdAt: joined, updatedAt: joined });
  // Goal dates use the database's date, like the app's deadline check does.
  const [{ today }] = await db.select({ today: sql<string>`CURRENT_DATE::text` }).from(users).where(eq(users.id, DEMO_USER_ID));

  // Categories, collections and videos, with a week of progress
  const videoIds = new Map<string, string>(); // YouTube id -> row id
  const lastTouched = new Map<string, Date>(); // YouTube id -> when it was last watched
  let order = 0;
  for (const [position, category] of DEMO_CATEGORIES.entries()) {
    const [categoryRow] = await db
      .insert(categories)
      .values({
        userId: DEMO_USER_ID, name: category.name, description: category.description, color: category.color,
        position, createdAt: joined, updatedAt: joined,
      })
      .returning({ id: categories.id });
    summary.categories++;

    for (const layout of category.collections) {
      const [collection] = await db
        .insert(collections)
        .values({
          userId: DEMO_USER_ID, categoryId: categoryRow.id, title: layout.title, description: layout.description,
          subject: layout.subject, createdAt: added(order), updatedAt: added(order),
        })
        .returning({ id: collections.id });
      summary.collections++;
      let lastActivity = added(order);

      for (const youtubeId of layout.videoIds) {
        const rows = buildDemoVideoRows(sources.get(youtubeId)!);
        const doneAt = completedAt.get(youtubeId);
        const watching = partly.get(youtubeId);
        const progress = doneAt
          ? { watchProgress: rows.video.duration, completed: true, completedAt: doneAt, updatedAt: doneAt }
          : watching
            ? { watchProgress: Math.round(rows.video.duration * watching.fraction), completed: false, updatedAt: watching.at }
            : { watchProgress: 0, completed: false, updatedAt: untouched(order) };
        const [video] = await db
          .insert(videos)
          .values({ ...rows.video, ...progress, userId: DEMO_USER_ID, collectionId: collection.id, status: 'processed', createdAt: added(order) })
          .returning({ id: videos.id });
        videoIds.set(youtubeId, video.id);
        lastTouched.set(youtubeId, progress.updatedAt);
        if (progress.updatedAt > lastActivity) lastActivity = progress.updatedAt;
        order++;

        const owner = { videoId: video.id, userId: DEMO_USER_ID };
        await db.insert(breakdowns).values({ ...owner, ...rows.breakdown });
        // A quiz the demo user took is saved as the app saves a submitted one, answers and score.
        const result = DEMO_QUIZ_RESULTS.find((r) => r.videoId === youtubeId);
        if (result && doneAt) {
          const taken = takeQuiz(rows.quiz.topics, result.score);
          await db.insert(quiz).values({ ...owner, title: rows.quiz.title, topics: taken.topics, isSubmitted: true, score: taken.correct, createdAt: doneAt, updatedAt: doneAt });
          summary.quizzesTaken.push({ youtubeId, correct: taken.correct, questions: rows.quiz.topics.reduce((n, t) => n + t.questions.length, 0) });
        } else {
          await db.insert(quiz).values({ ...owner, ...rows.quiz, isSubmitted: false, score: 0 });
        }
        await db.insert(readings).values({ ...owner, ...rows.readings });
        await db.insert(messages).values(
          rows.messages.map((m, i) => ({ videoId: video.id, ...m, createdAt: new Date(added(order).getTime() + (i + 1) * MINUTE) }))
        );

        summary.videos++;
        summary.quizQuestions += rows.quiz.topics.reduce((n, topic) => n + topic.questions.length, 0);
        summary.readingsKept += rows.readings.topics.reduce((n, topic) => n + topic.readings.length, 0);
        summary.readingsDropped.push(...rows.droppedReadings.map((d) => ({ youtubeId, ...d })));
        summary.messages += rows.messages.length;
        if (doneAt) summary.progress.completed++;
        if (watching) summary.progress.partlyWatched++;
      }
      await db.update(collections).set({ lastActivity }).where(eq(collections.id, collection.id));
    }
  }

  // Notes the demo user wrote while watching
  for (const note of DEMO_NOTES) {
    const owner = { videoId: videoIds.get(note.videoId)!, userId: DEMO_USER_ID };
    const writtenAt = lastTouched.get(note.videoId)!;
    await db.insert(notes).values({ ...owner, ...buildNote(note.blocks), createdAt: writtenAt, updatedAt: writtenAt });
    await db.insert(timestampNotes).values(
      note.timestamps.map(([timestamp, text]) => ({ ...owner, timestamp, note: text, createdAt: writtenAt, updatedAt: writtenAt }))
    );
    summary.notes++;
    summary.timestampNotes += note.timestamps.length;
  }

  // Timestamp notes left on other videos while watching them
  for (const { videoId, timestamps } of DEMO_TIMESTAMP_NOTES) {
    const owner = { videoId: videoIds.get(videoId)!, userId: DEMO_USER_ID };
    const writtenAt = lastTouched.get(videoId)!;
    await db.insert(timestampNotes).values(
      timestamps.map(([timestamp, text]) => ({ ...owner, timestamp, note: text, createdAt: writtenAt, updatedAt: writtenAt }))
    );
    summary.timestampNotes += timestamps.length;
  }

  // Goals, as the user typed them
  for (const goal of DEMO_GOALS) {
    const createdAt = t.ago(goal.createdDaysAgo * DAY);
    const [row] = await db
      .insert(goals)
      .values({
        userId: DEMO_USER_ID, title: goal.title, description: goal.description, color: goal.color,
        targetDate: addDays(today, goal.dueInDays), createdAt, updatedAt: createdAt,
      })
      .returning({ id: goals.id });
    await db.insert(goalVideos).values(goal.videoIds.map((id) => ({ goalId: row.id, videoId: videoIds.get(id)!, addedAt: createdAt })));
    summary.goals.total++;
    if (goal.videoIds.every((id) => completedAt.has(id))) summary.goals.achieved++;
  }

  // The roadmap, saved the way the app saves a generated one, backdated, and partly worked through
  const { content, dropped } = buildDemoRoadmap(generated.roadmap);
  const roadmapId = await createRoadmap(DEMO_USER_ID, content);
  const roadmapCreated = t.ago(5 * DAY);
  await db.update(roadmaps).set({ createdAt: roadmapCreated, updatedAt: roadmapCreated }).where(eq(roadmaps.id, roadmapId));
  const topicRows = await db
    .select({ id: roadmapTopics.id })
    .from(roadmapTopics)
    .where(eq(roadmapTopics.roadmapId, roadmapId))
    .orderBy(asc(roadmapTopics.position));
  for (const [i, [topicIndex, count]] of DEMO_PROGRESS.roadmapResourcesDone.entries()) {
    const topicId = topicRows[topicIndex].id;
    const doneAt = t.ago((4 - i) * DAY);
    const resources = await db
      .select({ id: roadmapResources.id })
      .from(roadmapResources)
      .where(eq(roadmapResources.topicId, topicId))
      .orderBy(asc(roadmapResources.position));
    const done = resources.slice(0, count).map((r) => r.id);
    await db.update(roadmapResources).set({ completed: true, completedAt: doneAt }).where(inArray(roadmapResources.id, done));
    summary.roadmap.resourcesDone += done.length;
    // As the app does (checkAndAutoCompleteTopic): a topic is done when all its resources are.
    if (done.length === resources.length) {
      await db.update(roadmapTopics).set({ completed: true, completedAt: doneAt }).where(eq(roadmapTopics.id, topicId));
      summary.roadmap.topicsDone++;
    }
  }
  summary.roadmap = {
    ...summary.roadmap,
    title: content.title,
    topics: content.topics.length,
    resources: content.topics.reduce((n, topic) => n + topic.resources.length, 0),
    linksDropped: dropped,
  };

  // Today's recommendations, as the dashboard would have saved them
  const recommended = buildDemoRecommendations(generated.recommendations);
  await db.insert(userRecommendations).values({ userId: DEMO_USER_ID, recommendations: recommended.recommendations, createdAt: today });
  summary.recommendations = { kept: recommended.recommendations.length, dropped: recommended.dropped };

  // Notifications, made by the app's own checks (a deadline reminder and a completed goal),
  // the completion dated to when the goal's last video was finished. Both stay unread:
  // the app lists only unread notifications.
  await checkAndSendDeadlineReminders(DEMO_USER_ID);
  await checkAndSendGoalCompletionNotifications(DEMO_USER_ID);
  for (const goal of DEMO_GOALS.filter((g) => g.videoIds.every((id) => completedAt.has(id)))) {
    const finished = new Date(Math.max(...goal.videoIds.map((id) => completedAt.get(id)!.getTime())));
    await db
      .update(notifications)
      .set({ createdAt: finished })
      .where(and(eq(notifications.userId, DEMO_USER_ID), eq(notifications.type, 'goal_completed'), sql`${notifications.message} LIKE ${`%"${goal.title}"%`}`));
  }
  summary.notifications = (await db.select({ id: notifications.id }).from(notifications).where(eq(notifications.userId, DEMO_USER_ID))).length;
  return summary;
}
