import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import logger from '../../lib/logger';
import { isDemoMode } from '../../lib/demoMode';
import { refreshDemoDates } from './db';

/** Constant-time comparison; hashing first makes both sides the same length, so length doesn't leak either. */
function sameSecret(given: string, expected: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

/**
 * GET /demo/refresh-dates: move the read-only demo's dates forward to today (./db.ts).
 * Vercel Cron calls it nightly (apps/api/vercel.json) with `Authorization: Bearer
 * <CRON_SECRET>`. It's the one route that writes in demo mode, so index.ts mounts it
 * before the demo guard, and it refuses everything except a demo-mode API called with
 * that secret. Nothing else reaches the database.
 */
export async function refreshDemoDatesRoute(req: Request, res: Response): Promise<void> {
  if (!isDemoMode()) {
    res.status(403).json({ error: 'Only available in the read-only demo (DEMO_MODE=true)' });
    return;
  }
  const secret = process.env.CRON_SECRET;
  const given = req.get('authorization') ?? '';
  if (!secret || !sameSecret(given, `Bearer ${secret}`)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const shift = await refreshDemoDates();
    logger.info(`Demo dates: moved ${shift.days} day(s) forward to ${shift.today}`);
    res.json(shift);
  } catch (error) {
    logger.error('Could not refresh the demo dates:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
