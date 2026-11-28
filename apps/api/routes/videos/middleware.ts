import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { getUserVideoCount } from './db';

/**
 * Optional per-user video cap for publicly hosted instances.
 *
 * Set MAX_VIDEOS_PER_USER to a positive integer to limit how many videos each
 * user can add (useful for demo deployments where you pay the LLM bill).
 * Leave it unset for no limit.
 */
const MAX_VIDEOS_PER_USER = Number(process.env.MAX_VIDEOS_PER_USER) || 0;

export async function enforceVideoCap(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!MAX_VIDEOS_PER_USER) return next();

  try {
    const count = await getUserVideoCount(req.user!.id);
    if (count >= MAX_VIDEOS_PER_USER) {
      res.status(403).json({
        error: 'Video limit reached',
        message: `This instance allows up to ${MAX_VIDEOS_PER_USER} videos per user.`,
        limit: MAX_VIDEOS_PER_USER,
      });
      return;
    }
    next();
  } catch (error) {
    console.error('Error in enforceVideoCap middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
