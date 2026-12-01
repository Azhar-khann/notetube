import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../db';
import { categories, collections, goalVideos, goals, videos } from '../db/schema';
import { getUserStats } from '../routes/user/db';
import { getLocalUser } from '../middleware/auth';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

beforeEach(async () => {
  for (const table of [goalVideos, goals, videos, collections, categories]) await db.delete(table);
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

