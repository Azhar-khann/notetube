import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { categories, collections, goalVideos, goals, notifications, quiz, userRecommendations, users, videos } from '../db/schema';
import { generateText } from '../lib/llm';
import { DEMO_MODE_MESSAGE } from '../lib/demoMode';
import { attachLocalUser, getLocalUser, loadLocalUser } from '../middleware/auth';
import { demoModeGuard, isAllowedInDemo } from '../middleware/demoMode';
import categoriesRouter from '../routes/categories/routes';
import userRouter from '../routes/user/route';
import notificationsRouter from '../routes/notifications/routes';
import generationTasksRouter from '../routes/generation-tasks/routes';
import breakdownRouter from '../routes/breakdown/routes';
import notesRouter from '../routes/notes/routes';
import quizRouter from '../routes/quiz/routes';
import type { QuizTopic } from '../routes/quiz/types';
import { fakeOpenAI, resetFakeOpenAI } from './helpers/fakeOpenAI';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

// The real routers, mounted in the same order as index.ts, on a throwaway port.
const app = express();
app.use(demoModeGuard);
app.use(attachLocalUser as any);
app.use(express.json());
app.use('/user', userRouter);
app.use('/categories', categoriesRouter);
app.use('/notifications', notificationsRouter);
app.use('/', breakdownRouter);
app.use('/', quizRouter);
app.use('/', notesRouter);
app.use('/generation-tasks', generationTasksRouter);

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

beforeAll(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());
afterEach(() => {
  vi.unstubAllEnvs();
  resetFakeOpenAI();
});

async function request(method: string, path: string, body?: unknown) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const newCategory = { name: 'Physics', description: 'Mechanics and waves', color: '#60A5FA' };

describe('demo mode guard', () => {
  it('refuses a write with a 403 that points to the repo, and writes nothing', async () => {
    vi.stubEnv('DEMO_MODE', 'true');
    const before = await db.select().from(categories);

    const res = await request('POST', '/categories', newCategory);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe(DEMO_MODE_MESSAGE);
    expect(res.body.message).toContain('https://github.com/Azhar-khann/notetube');
    expect(await db.select().from(categories)).toEqual(before);
  });

  it('lets the same write through when DEMO_MODE is unset', async () => {
    const res = await request('POST', '/categories', newCategory);

    expect(res.status).toBe(201);
    const rows = await db.select().from(categories).where(eq(categories.id, res.body.id));
    expect(rows).toHaveLength(1);
  });

  it('serves the reads the demo pages make', async () => {
    vi.stubEnv('DEMO_MODE', 'true');
    const res = await request('GET', '/categories');

    expect(res.status).toBe(200);
    expect(res.body.map((c: { name: string }) => c.name)).toContain('Physics');
  });

  it('refuses the GETs that write or call a model, and no model request is sent', async () => {
    vi.stubEnv('DEMO_MODE', 'true');
    const requests = fakeOpenAI(['unused']);
    const video = '00000000-0000-4000-8000-000000000001';
    const blocked = [
      '/generation-tasks/active', // expires stale tasks
      `/videos/${video}/breakdown/subtopics/${video}/details`, // model call on a cache miss
    ];

    for (const path of blocked) {
      const res = await request('GET', path);
      expect(res.status, path).toBe(403);
    }
    expect(requests).toHaveLength(0);
  });

  it('allows only the listed routes', () => {
    expect(isAllowedInDemo('GET', '/videos/abc')).toBe(true);
    expect(isAllowedInDemo('GET', '/videos/abc/quiz/')).toBe(true);
    expect(isAllowedInDemo('HEAD', '/categories')).toBe(true);
    expect(isAllowedInDemo('POST', '/videos/abc/quiz/submit')).toBe(true);
    expect(isAllowedInDemo('POST', '/videos/abc/quiz/generate')).toBe(false);
    expect(isAllowedInDemo('POST', '/videos/add-video')).toBe(false);
    expect(isAllowedInDemo('PUT', '/videos/abc/progress')).toBe(false);
    expect(isAllowedInDemo('GET', '/videos/abc/timestamp-notes')).toBe(true);
    expect(isAllowedInDemo('POST', '/videos/abc/timestamp-notes')).toBe(false);
    expect(isAllowedInDemo('GET', '/user/recommendations')).toBe(true); // served from the seed in demo mode
    expect(isAllowedInDemo('GET', '/notifications')).toBe(true); // creates none in demo mode
    expect(isAllowedInDemo('PATCH', '/notifications/read-all')).toBe(false);
    expect(isAllowedInDemo('PUT', '/videos/abc/notes')).toBe(false);
    // Goals and roadmaps are readable, never writable.
    expect(isAllowedInDemo('GET', '/goals')).toBe(true);
    expect(isAllowedInDemo('GET', '/roadmaps/abc')).toBe(true);
    expect(isAllowedInDemo('POST', '/goals')).toBe(false);
    expect(isAllowedInDemo('POST', '/roadmaps')).toBe(false);
    expect(isAllowedInDemo('PATCH', '/goals/abc')).toBe(false);
    expect(isAllowedInDemo('PATCH', '/roadmaps/abc/topics/def/completion')).toBe(false);
    expect(isAllowedInDemo('GET', '/roadmaps/abc/topics')).toBe(false);
  });
});

describe('quiz in demo mode', () => {
  it('grades a submission without saving it', async () => {
    const user = await getLocalUser();
    const [category] = await db.insert(categories).values({ userId: user.id, name: 'Math', color: '#60A5FA' }).returning();
    const [collection] = await db.insert(collections).values({ userId: user.id, categoryId: category.id, title: 'Infinity' }).returning();
    const [video] = await db
      .insert(videos)
      .values({ userId: user.id, collectionId: collection.id, youtubeVideoId: 'Uj3_KqkI9Zo', title: 'Hotel', duration: 345, watchProgress: 0 })
      .returning();
    const choices = [0, 1, 2, 3].map((choiceIndex) => ({ choiceIndex, choice: `Choice ${choiceIndex}` }));
    await db.insert(quiz).values({
      videoId: video.id,
      userId: user.id,
      title: 'Infinity',
      topics: [
        {
          name: 'Countable infinity',
          questions: [
            { id: 1, question: 'Q1', choices, correctAnswer: 2, userAnswer: null },
            { id: 2, question: 'Q2', choices, correctAnswer: 0, userAnswer: null },
          ],
        },
      ],
    });
    vi.stubEnv('DEMO_MODE', 'true');

    const res = await request('POST', `/videos/${video.id}/quiz/submit`, { answers: { '1': 2, '2': 3 } });

    expect(res.status).toBe(200);
    expect(res.body.quiz).toMatchObject({ isSubmitted: true, score: 1 });
    expect(res.body.quiz.topics[0].questions.map((q: { userAnswer: number }) => q.userAnswer)).toEqual([2, 3]);

    const [saved] = await db.select().from(quiz).where(eq(quiz.videoId, video.id));
    expect(saved.isSubmitted).toBe(false);
    expect(saved.score).toBe(0);
    expect((saved.topics as QuizTopic[])[0].questions[0].userAnswer).toBeNull();

    // And the next visitor gets the quiz without its answers.
    const next = await request('GET', `/videos/${video.id}/quiz`);
    expect(next.body.isSubmitted).toBe(false);
    expect(next.body.topics[0].questions[0]).not.toHaveProperty('correctAnswer');
  });
});

describe('GETs that normally write, in demo mode', () => {
  it('lists notifications without creating the deadline reminder a GET would normally add', async () => {
    const user = await getLocalUser();
    const [category] = await db.insert(categories).values({ userId: user.id, name: 'SQL', color: '#10B981' }).returning();
    const [collection] = await db.insert(collections).values({ userId: user.id, categoryId: category.id, title: 'Databases' }).returning();
    const [video] = await db
      .insert(videos)
      .values({ userId: user.id, collectionId: collection.id, youtubeVideoId: 'HXV3zeQKqGY', title: 'SQL', duration: 15639, watchProgress: 0 })
      .returning();
    const dueInThreeDays = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const [goal] = await db.insert(goals).values({ userId: user.id, title: 'Learn SQL', color: '#10B981', targetDate: dueInThreeDays }).returning();
    await db.insert(goalVideos).values({ goalId: goal.id, videoId: video.id });
    vi.stubEnv('DEMO_MODE', 'true');

    const res = await request('GET', '/notifications');

    expect(res.status).toBe(200);
    expect(await db.select().from(notifications)).toHaveLength(0);
  });

  it('serves saved recommendations of any date and never generates new ones', async () => {
    const user = await getLocalUser();
    const saved = [{ id: 'r1', type: 'video', title: 'Attention', description: 'd', link: 'https://www.youtube.com/watch?v=x', totalDuration: 20, matchPercentage: 90, added: false }];
    await db.insert(userRecommendations).values({ userId: user.id, recommendations: saved, createdAt: '2026-01-01' });
    vi.stubEnv('DEMO_MODE', 'true');
    const requests = fakeOpenAI(['unused']);

    const res = await request('GET', '/user/recommendations');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(saved);
    expect(requests).toHaveLength(0);
  });
});

describe('model calls and startup in demo mode', () => {
  it('refuses to build a model client, so nothing is sent to OpenAI', async () => {
    vi.stubEnv('DEMO_MODE', 'true');
    const requests = fakeOpenAI(['Hello']);

    await expect(generateText('chat', 'Hi')).rejects.toThrow('Model calls are disabled in demo mode');
    expect(requests).toHaveLength(0);
  });

  it('does not create the local user when the database is empty', async () => {
    for (const table of [goalVideos, goals, notifications, userRecommendations]) await db.delete(table);
    await db.delete(quiz);
    await db.delete(videos);
    await db.delete(collections);
    await db.delete(categories);
    await db.delete(users);
    vi.stubEnv('DEMO_MODE', 'true');

    await expect(loadLocalUser()).rejects.toThrow('pnpm demo:seed');
    expect(await db.select().from(users)).toHaveLength(0);
  });
});
