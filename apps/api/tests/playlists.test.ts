import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { attachLocalUser } from '../middleware/auth';
import videosRouter from '../routes/videos/route';
import { PLAYLIST_NEEDS_KEY_MESSAGE } from '../routes/videos/services/fetchDetails';

vi.mock('../db', async () => {
  const { createTestDb } = await import('./helpers/testDb');
  return { db: await createTestDb() };
});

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
