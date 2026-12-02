import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { db } from '../db';
import { categories, collections, goalVideos, goals, quiz, videos } from '../db/schema';
import { getCurrentCollection, getUserStats } from '../routes/user/db';
import { getCollectionById } from '../routes/collections/db';
import { attachLocalUser, getLocalUser } from '../middleware/auth';
import userRouter from '../routes/user/route';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

beforeEach(async () => {
  for (const table of [goalVideos, goals, quiz, videos, collections, categories]) await db.delete(table);
});

describe('getUserStats', () => {
  it('counts each completed video once in the watch time, and achieved goals from their videos', async () => {
    const user = await getLocalUser();
    const [category] = await db.insert(categories).values({ userId: user.id, name: 'Math', color: '#60A5FA' }).returning();
    const [first, second] = await db
      .insert(collections)
      .values([{ userId: user.id, categoryId: category.id, title: 'A' }, { userId: user.id, categoryId: category.id, title: 'B' }])
      .returning();
    const [done, started] = await db
      .insert(videos)
      .values([
        { userId: user.id, collectionId: first.id, youtubeVideoId: 'a', title: 'Done', duration: 3600, watchProgress: 3600, completed: true },
        { userId: user.id, collectionId: second.id, youtubeVideoId: 'b', title: 'Started', duration: 1800, watchProgress: 600 },
      ])
      .returning();
    const [achieved, inProgress] = await db
      .insert(goals)
      .values([
        { userId: user.id, title: 'One', color: '#3B82F6', targetDate: '2027-01-01' },
        { userId: user.id, title: 'Two', color: '#3B82F6', targetDate: '2027-01-01' },
        { userId: user.id, title: 'Empty', color: '#3B82F6', targetDate: '2027-01-01' },
      ])
      .returning();
    await db.insert(goalVideos).values([
      { goalId: achieved.id, videoId: done.id },
      { goalId: inProgress.id, videoId: done.id },
      { goalId: inProgress.id, videoId: started.id },
    ]);

    const stats = await getUserStats(user.id);

    // 60 minutes, not 60 x 2 collections x 3 goals; one goal has every video completed (an empty one doesn't count).
    expect(stats).toMatchObject({ totalCollections: 2, totalVideos: 2, completedVideos: 1, totalGoals: 3, completedGoals: 1, totalWatchTime: 60 });
  });
});

/** A collection with one video (completed `daysAgo` days ago, if given), for the tests below. */
async function videoIn(userId: string, collectionId: string, completedDaysAgo?: number) {
  const completedAt = completedDaysAgo === undefined ? null : new Date(Date.now() - completedDaysAgo * 86_400_000);
  const [video] = await db
    .insert(videos)
    .values({
      userId, collectionId, youtubeVideoId: 'v', title: 'Video', duration: 600, watchProgress: completedAt ? 600 : 0,
      completed: completedAt !== null, completedAt,
    })
    .returning();
  return video;
}

async function collectionFor(userId: string) {
  const [category] = await db.insert(categories).values({ userId, name: 'Math', color: '#10B981' }).returning();
  const [collection] = await db.insert(collections).values({ userId, categoryId: category.id, title: 'Linear Algebra' }).returning();
  return collection;
}

describe('GET /user/weekly-activity', () => {
  it('returns the last 7 days, oldest first and today last, so a Monday still has a week behind it', async () => {
    const user = await getLocalUser();
    const collection = await collectionFor(user.id);
    for (const daysAgo of [0, 0, 3, 8]) await videoIn(user.id, collection.id, daysAgo); // 8 days ago is outside the window

    const app = express();
    app.use(attachLocalUser as any);
    app.use('/user', userRouter);
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/user/weekly-activity`);
    const week = (await res.json()) as { day: string; date: string; videosCompleted: number }[];
    server.close();

    const today = new Date();
    expect(week.map((d) => d.date)).toEqual(
      [6, 5, 4, 3, 2, 1, 0].map((n) => new Date(today.getTime() - n * 86_400_000).toISOString().slice(0, 10))
    );
    expect(week.at(-1)!.day).toBe(today.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }));
    expect(week.map((d) => d.videosCompleted)).toEqual([0, 0, 0, 1, 0, 0, 2]);
  });
});

describe('GET /user/monthly-learning-hours', () => {
  it('counts the last 30 days, today included, whatever the calendar month', async () => {
    const user = await getLocalUser();
    const collection = await collectionFor(user.id);
    const watched = (daysAgo: number, seconds: number) =>
      db.insert(videos).values({
        userId: user.id, collectionId: collection.id, youtubeVideoId: 'v', title: 'Video', duration: 7200,
        watchProgress: seconds, updatedAt: new Date(Date.now() - daysAgo * 86_400_000),
      });
    await watched(0, 3600); // today
    await watched(29, 1800); // the window's first day
    await watched(30, 7200); // just outside it
    await watched(45, 7200);

    const app = express();
    app.use(attachLocalUser as any);
    app.use('/user', userRouter);
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/user/monthly-learning-hours`);
    const hours = (await res.json()) as { totalHours: number; collections: { collectionName: string; hours: number; videoCount: number }[] };
    server.close();

    expect(hours.totalHours).toBe(1.5);
    expect(hours.collections).toMatchObject([{ collectionName: 'Linear Algebra', hours: 1.5, videoCount: 2 }]);
  });
});

describe('collection quiz scores', () => {
  it('divide correct answers by questions, not by topics', async () => {
    const user = await getLocalUser();
    const collection = await collectionFor(user.id);
    const video = await videoIn(user.id, collection.id, 1);
    const question = (id: number) => ({ id, question: 'Q', choices: [], correctAnswer: 0, userAnswer: 0 });
    // 2 topics of 4 questions, 6 right: 75% (dividing by the 2 topics gave 300%)
    await db.insert(quiz).values({
      videoId: video.id, userId: user.id, title: 'Quiz', isSubmitted: true, score: 6,
      topics: [{ name: 'A', questions: [1, 2, 3, 4].map(question) }, { name: 'B', questions: [5, 6, 7, 8].map(question) }],
    });

    expect((await getCollectionById(collection.id, user.id))?.overallQuizScore).toBe(75);
    expect((await getCurrentCollection(user.id))?.overallQuizScore).toBe(75);
  });
});
