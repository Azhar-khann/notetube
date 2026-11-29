import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { generationTasks, videos } from '../db/schema';
import { attachLocalUser, getLocalUser } from '../middleware/auth';
import videosRouter from '../routes/videos/route';
import { createVideoCollection, createVideoWithoutBreakdown, getOrCreateUncategorisedCategory, getUserVideoCount } from '../routes/videos/db';
import { createTask } from '../routes/generation-tasks/db';
import { addPlaylistProcess } from '../routes/videos/services/addPlaylistProcess';
import { PLAYLIST_NEEDS_KEY_MESSAGE, fetchPlaylistDetails, fetchVideoDetails } from '../routes/videos/services/fetchDetails';

// routes/videos/middleware.ts reads the cap when it loads, so set it before any import runs.
vi.hoisted(() => {
  process.env.MAX_VIDEOS_PER_USER = '3';
});

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

// No network and no LLM: fake the YouTube fetchers and the generation steps.
vi.mock('../routes/videos/services/fetchDetails', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../routes/videos/services/fetchDetails')>()),
  fetchPlaylistDetails: vi.fn(),
  fetchVideoDetails: vi.fn(),
}));
vi.mock('../routes/videos/services/generateVideoBreakdown', () => ({
  generateVideoBreakdown: vi.fn(async () => ({ overallSummary: 'Summary', topics: [] })),
}));
vi.mock('../routes/videos/services/generateSimplifiedChapters', () => ({ generateSimplifiedChapters: vi.fn(async () => []) }));
vi.mock('../routes/videos/services/generateVideoDescription', () => ({ generateVideoDescription: vi.fn(async () => 'Description') }));
vi.mock('../shared/services/determineSubject', () => ({ determineSubject: vi.fn(async () => 'Mathematics') }));

/** POST JSON to the videos router on a throwaway port, the way the web app calls it. */
async function post(path: string, body: unknown) {
  const app = express();
  app.use(attachLocalUser as any);
  app.use(express.json());
  app.use('/videos', videosRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(() => {
  delete process.env.MAX_VIDEOS_PER_USER;
});

describe('POST /videos/add-playlist', () => {
  it('rejects playlists up front when there is no Scrape Creators key', async () => {
    vi.stubEnv('SCRAPE_CREATORS_API_KEY', '');

    const res = await post('/videos/add-playlist', {
      youtubePlaylistLink: 'https://www.youtube.com/playlist?list=PL1234567890',
    });

    // The web app shows `message` in its error toast.
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(PLAYLIST_NEEDS_KEY_MESSAGE);
  });
});

describe('addPlaylistProcess with MAX_VIDEOS_PER_USER=3', () => {
  it('adds only as many videos as fit and reports how many were skipped', async () => {
    const user = await getLocalUser();
    const categoryId = await getOrCreateUncategorisedCategory(user.id);
    const collectionId = await createVideoCollection(user.id, categoryId, 'Existing', '', 'Mathematics');
    await createVideoWithoutBreakdown(user.id, collectionId, 'existing000', 'Already in the library', 60);

    vi.mocked(fetchPlaylistDetails).mockResolvedValue({
      title: 'Five videos',
      description: '',
      channel: 'C',
      videoCount: 5,
      // Video 2 is 5 hours long: there is no length limit, long videos are chunked.
      videos: [1, 2, 3, 4, 5].map((n) => ({ videoId: `playlist00${n}`, title: `Video ${n}`, duration: n === 2 ? 5 * 3600 : 120 })),
    });
    vi.mocked(fetchVideoDetails).mockResolvedValue({
      title: 'Video 1',
      description: '',
      duration: 120,
      channel: 'C',
      transcript: [{ text: 'hello', startMs: 0, endMs: 1000 }],
    });

    const taskId = await createTask(user.id, 'add_playlist');
    await addPlaylistProcess(user.id, 'PL123', taskId);

    expect(await getUserVideoCount(user.id)).toBe(3);
    const [task] = await db.select().from(generationTasks).where(eq(generationTasks.id, taskId));
    expect(task.status).toBe('completed');
    expect(task.result).toMatchObject({ videosAdded: 2, skippedByLimit: 3, videoLimit: 3 });
    const added = await db.select({ id: videos.youtubeVideoId }).from(videos).where(eq(videos.userId, user.id));
    expect(added.map((v) => v.id).sort()).toEqual(['existing000', 'playlist001', 'playlist002']);
  });

  it('refuses the playlist when the cap is already reached', async () => {
    const user = await getLocalUser(); // now has 3 videos from the previous test
    const taskId = await createTask(user.id, 'add_playlist');

    await expect(addPlaylistProcess(user.id, 'PL123', taskId)).rejects.toThrow(
      'Video limit reached: this instance allows up to 3 videos per user.'
    );
    expect(await getUserVideoCount(user.id)).toBe(3);
  });
});
