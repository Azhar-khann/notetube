import { Request, Response, NextFunction } from 'express';
import { getAuth } from '@clerk/express';
import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: {
    id: string;           // Internal UUID
    clerkId: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    subscription: string;
    status: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId: clerkUserId } = getAuth(req) as { userId: string };

    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Lookup internal UUID from Clerk ID
    const [user] = await db
      .select({
        id: users.id,
        clerkId: users.clerkId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        subscription: users.subscription,
        status: users.status,
      })
      .from(users)
      .where(eq(users.clerkId, clerkUserId));

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    req.user = {
      id: user.id,
      clerkId: user.clerkId,
      email: user.email ?? '',
      firstName: user.firstName,
      lastName: user.lastName,
      subscription: user.subscription ?? 'free',
      status: user.status ?? 'active',
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
