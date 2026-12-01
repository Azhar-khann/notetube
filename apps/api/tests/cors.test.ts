import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import cors from 'cors';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { corsOptions, frontendOrigins } from '../lib/cors';

afterEach(() => vi.unstubAllEnvs());

/** The allow-origin header a request from `origin` gets, on GET and on a preflight. */
async function allowedOrigin(origin: string) {
  const app = express();
  app.use(cors(corsOptions()));
  app.get('/home', (_req, res) => res.send('Hello World'));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const get = await fetch(`${base}/home`, { headers: { Origin: origin } });
    const preflight = await fetch(`${base}/home`, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
    });
    return { get: get.headers.get('access-control-allow-origin'), preflight: preflight.headers.get('access-control-allow-origin') };
  } finally {
    server.close();
  }
}

describe('CORS', () => {
  it('reads one origin or a comma-separated list from FRONTEND_URL', () => {
    expect(frontendOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(frontendOrigins('https://www.notetubeai.com/, https://notetube-demo.vercel.app ,')).toEqual([
      'https://www.notetubeai.com',
      'https://notetube-demo.vercel.app',
    ]);
  });

  it("lets each of the web app's origins read answers, and no other", async () => {
    vi.stubEnv('FRONTEND_URL', 'https://www.notetubeai.com,https://notetube-demo.vercel.app');

    for (const origin of ['https://www.notetubeai.com', 'https://notetube-demo.vercel.app']) {
      expect(await allowedOrigin(origin)).toEqual({ get: origin, preflight: origin });
    }
    for (const origin of ['https://notetubeai.com', 'https://example.com', 'https://notetube-demo.vercel.app.example.com']) {
      expect(await allowedOrigin(origin)).toEqual({ get: null, preflight: null });
    }
  });

  it('allows the local web app by default', async () => {
    vi.stubEnv('FRONTEND_URL', '');

    expect((await allowedOrigin('http://localhost:3000')).get).toBe('http://localhost:3000');
    expect((await allowedOrigin('http://localhost:4000')).get).toBeNull();
  });
});
