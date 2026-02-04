import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { getUser } from '../user/db';
import { getUserVideoCount } from '../collections/db';

/**
 * Middleware to check video limit based on user subscription
 * - Free users: 1 video max
 * - Pro (active): unlimited
 * - Pro (inactive): 1 video max
 */
export async function checkVideoLimit(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Get user subscription info
    const user = await getUser(req.user!.id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Get current video count
    const videoCount = await getUserVideoCount(req.user!.id);

    // Determine if user has Pro active subscription
    const hasActiveProSubscription =
      user.subscription === 'pro' && user.status === 'active';

    // Check limits
    if (!hasActiveProSubscription && videoCount >= 1) {
      res.status(403).json({
        error: 'Video limit reached',
        message: 'You have reached the maximum number of videos allowed for your subscription. Upgrade to Pro for unlimited videos.',
        currentCount: videoCount,
        limit: 1,
        subscription: user.subscription,
        status: user.status
      });
      return;
    }

    // User is within limits, proceed
    next();
  } catch (error) {
    console.error('Error in checkVideoLimit middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
