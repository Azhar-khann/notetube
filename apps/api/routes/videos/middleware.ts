import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { getUser } from '../user/db';

/**
 * Middleware to check subscription status before allowing video creation
 * - Free users (no trial started): blocked, must start trial
 * - Free users (trial expired): blocked, must subscribe
 * - Pro (active): allowed (includes active trial)
 * - Pro (cancelled but trial still active): allowed until trial ends
 */
export async function checkVideoLimit(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await getUser(req.user!.id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Check if user has an active subscription (includes active trial)
    const isTrialStillActive = user.trialEndsAt
      ? new Date(user.trialEndsAt) > new Date()
      : false;

    const hasActiveSubscription =
      user.subscription === 'pro' &&
      (user.status === 'active' || (user.status === 'cancelled' && isTrialStillActive));

    if (!hasActiveSubscription) {
      const hasTrialExpired = user.trialEndsAt !== null;

      res.status(403).json({
        error: 'Subscription required',
        message: hasTrialExpired
          ? 'Your trial has ended. Subscribe to continue adding videos.'
          : 'Start your free 7-day trial to begin adding videos.',
        subscription: user.subscription,
        status: user.status,
        requiresTrial: !hasTrialExpired,
        requiresSubscription: hasTrialExpired,
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Error in checkVideoLimit middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
