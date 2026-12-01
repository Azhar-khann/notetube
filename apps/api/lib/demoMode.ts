/**
 * Read-only demo mode (DEMO_MODE=true).
 *
 * A public demo serves videos that were processed in advance (pnpm demo:seed), so it
 * costs nothing to run: requests that would write data or call a model are refused
 * with a 403 (middleware/demoMode.ts), and lib/llm.ts refuses to build a model client
 * as a backstop. Read per call, so tests can switch it with vi.stubEnv.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true';
}

export const REPO_URL = 'https://github.com/Azhar-khann/notetube';

export const DEMO_MODE_MESSAGE =
  `This is a read-only demo, so it can't save changes or call AI models. ` +
  `Run Notetube yourself to use your own videos: ${REPO_URL}`;
