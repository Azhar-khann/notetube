import type { NextFunction, Request, Response } from 'express';
import { DEMO_MODE_MESSAGE, isDemoMode } from '../lib/demoMode';

const ID = '[^/]+';

/**
 * The only requests the API serves in demo mode: the reads the demo pages make.
 * It's an allowlist rather than a list of writes because some GETs write or call a
 * model too (GET .../subtopics/:id/details generates on a cache miss, GET
 * /generation-tasks/active expires stale tasks; GET /notifications and GET
 * /user/recommendations do too, except in demo mode), and a new route should be
 * refused until someone adds it here.
 */
export const DEMO_ROUTES: ReadonlyArray<readonly [method: string, path: RegExp]> = [
  ['GET', /^\/home$/],
  ['GET', /^\/user(\/(stats|collections\/current|knowledge-structure|weekly-activity|monthly-learning-hours|recommendations))?$/],
  ['GET', /^\/notifications$/],
  ['GET', /^\/categories$/],
  ['GET', new RegExp(`^/collections/${ID}(/videos)?$`)],
  // Only processed videos are seeded, and routes/videos/route.ts never starts processing in demo mode.
  ['GET', new RegExp(`^/videos/${ID}$`)],
  ['GET', new RegExp(`^/videos/${ID}/(breakdown|quiz|readings|messages|notes|timestamp-notes)$`)],
  // Goals and roadmaps are shown read-only (also matches GET /goals/categories-with-videos, a plain read).
  ['GET', new RegExp(`^/(goals|roadmaps)(/${ID})?$`)],
  // Grades the quiz without saving it (routes/quiz/routes.ts), so visitors can play it.
  ['POST', new RegExp(`^/videos/${ID}/quiz/submit$`)],
];

export function isAllowedInDemo(method: string, path: string): boolean {
  const m = method === 'HEAD' ? 'GET' : method;
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path; // Express also matches a trailing slash
  return DEMO_ROUTES.some(([routeMethod, pattern]) => routeMethod === m && pattern.test(p));
}

/**
 * In demo mode, refuse every request that isn't in DEMO_ROUTES with a 403 that points
 * to the repo. Mounted after cors() (so the browser can read the message) and before
 * the local-user middleware (so a refused request never touches the database).
 */
export function demoModeGuard(req: Request, res: Response, next: NextFunction): void {
  if (!isDemoMode() || req.method === 'OPTIONS' || isAllowedInDemo(req.method, req.path)) {
    next();
    return;
  }
  res.status(403).json({ error: 'Read-only demo', message: DEMO_MODE_MESSAGE });
}
