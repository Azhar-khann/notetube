import { db } from '../../db';
import { users, collections, videos, goals, quiz, userRecommendations } from '../../db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import type {
  UserStatsQueryResult,
  WeeklyActivityQueryResult,
  KnowledgeStructureQueryResult,
  Collection,
  CollectionWithVideos,
  User,
  MonthlyLearningHours,
  LearningHourItem
} from './types';

interface CreateUserInput {
  clerkId: string;
  email: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
}

/**
 * Create a new user from Clerk webhook
 */
export async function createUser(user: CreateUserInput) {
  return await db
    .insert(users)
    .values({
      clerkId: user.clerkId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    });
}

/**
 * Get user statistics including collections, videos, completed videos, and watch time
 */
export async function getUserStats(userId: string): Promise<UserStatsQueryResult> {
  const [row] = await db
    .select({
      totalCollections: sql<number>`COUNT(DISTINCT ${collections.id})::integer`,
      totalVideos: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
      completedVideos: sql<number>`COUNT(DISTINCT CASE WHEN ${videos.completed} = true THEN ${videos.id} END)::integer`,
      totalWatchTime: sql<number>`COALESCE(SUM(CASE WHEN ${videos.completed} = true THEN ${videos.duration} ELSE 0 END) / 60, 0)::integer`,
      totalGoals: sql<number>`COUNT(DISTINCT ${goals.id})::integer`,
      completedGoals: sql<number>`COUNT(DISTINCT CASE WHEN ${goals.completed} = true THEN ${goals.id} END)::integer`,
    })
    .from(users)
    .leftJoin(collections, eq(users.id, collections.userId))
    .leftJoin(videos, eq(users.id, videos.userId))
    .leftJoin(goals, eq(users.id, goals.userId))
    .where(eq(users.id, userId))
    .groupBy(users.id);

  return row || {
    totalCollections: 0,
    totalVideos: 0,
    completedVideos: 0,
    totalWatchTime: 0,
    totalGoals: 0,
    completedGoals: 0
  };
}

/**
 * Get the current collection (collection of most recently updated video) with details
 */
export async function getCurrentCollection(userId: string): Promise<Collection | null> {
  // First, find the most recently updated video (this is the last watched video)
  const [lastWatchedVideo] = await db
    .select({
      id: videos.id,
      title: videos.title,
      duration: videos.duration,
      watchProgress: videos.watchProgress,
      collectionId: videos.collectionId,
    })
    .from(videos)
    .where(eq(videos.userId, userId))
    .orderBy(desc(videos.updatedAt))
    .limit(1);

  if (!lastWatchedVideo) {
    return null;
  }

  const collectionId = lastWatchedVideo.collectionId;

  // Get collection details for that collection
  const [collection] = await db
    .select({
      id: collections.id,
      title: collections.title,
      description: collections.description,
      subject: collections.subject,
      lastActivity: collections.lastActivity,
      videoCount: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
      completedVideos: sql<number>`COUNT(DISTINCT CASE WHEN ${videos.completed} = true THEN ${videos.id} END)::integer`,
      totalQuizzes: sql<number>`COUNT(DISTINCT ${quiz.videoId})::integer`,
      quizzesCompleted: sql<number>`COUNT(DISTINCT CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.videoId} END)::integer`,
      overallQuizScore: sql<number>`CASE
        WHEN COUNT(DISTINCT CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.videoId} END) > 0
        THEN (
          SUM(CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.score} ELSE 0 END)::float /
          SUM(CASE WHEN ${quiz.isSubmitted} = true THEN jsonb_array_length(${quiz.topics}::jsonb) ELSE 0 END)::float * 100
        )::integer
        ELSE 0
      END`,
    })
    .from(collections)
    .leftJoin(videos, eq(collections.id, videos.collectionId))
    .leftJoin(quiz, eq(videos.id, quiz.videoId))
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .groupBy(collections.id, collections.title, collections.description, collections.subject, collections.lastActivity);

  if (!collection) {
    return null;
  }

  return {
    id: collection.id,
    title: collection.title ?? '',
    description: collection.description ?? '',
    subject: collection.subject ?? '',
    videoCount: collection.videoCount,
    completedVideos: collection.completedVideos,
    overallQuizScore: collection.overallQuizScore,
    quizzesCompleted: collection.quizzesCompleted,
    totalQuizzes: collection.totalQuizzes,
    lastActivity: collection.lastActivity instanceof Date ? collection.lastActivity.toISOString() : String(collection.lastActivity ?? ''),
    lastWatchedVideo: {
      id: lastWatchedVideo.id,
      title: lastWatchedVideo.title,
      duration: lastWatchedVideo.duration,
      watchProgress: lastWatchedVideo.watchProgress
    }
  };
}

/**
 * Get weekly learning activity (videos completed per day for the current week)
 */
export async function getWeeklyActivity(userId: string): Promise<WeeklyActivityQueryResult[]> {
  const rows = await db
    .select({
      dayOfWeek: sql<number>`EXTRACT(DOW FROM ${videos.completedAt})::integer`,
      videosCompleted: sql<number>`COUNT(${videos.id})::integer`,
    })
    .from(videos)
    .where(
      and(
        eq(videos.userId, userId),
        eq(videos.completed, true),
        sql`${videos.completedAt} >= date_trunc('week', CURRENT_DATE)`,
        sql`${videos.completedAt} < date_trunc('week', CURRENT_DATE) + interval '1 week'`
      )
    )
    .groupBy(sql`EXTRACT(DOW FROM ${videos.completedAt})`)
    .orderBy(sql`EXTRACT(DOW FROM ${videos.completedAt})`);

  return rows;
}

/**
 * Get knowledge structure (video count grouped by subject)
 */
export async function getKnowledgeStructure(userId: string): Promise<KnowledgeStructureQueryResult[]> {
  const rows = await db
    .select({
      subject: collections.subject,
      videoCount: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
    })
    .from(collections)
    .leftJoin(videos, eq(collections.id, videos.collectionId))
    .where(
      and(
        eq(collections.userId, userId),
        sql`${collections.subject} IS NOT NULL`
      )
    )
    .groupBy(collections.subject)
    .orderBy(sql`COUNT(DISTINCT ${videos.id}) DESC`);

  return rows as KnowledgeStructureQueryResult[];
}

/**
 * Get all collections with their videos for AI recommendation generation
 * Returns collections ordered by last_activity (most recent first)
 */
export async function getCollectionsWithVideosForRecommendations(
  userId: string
): Promise<CollectionWithVideos[]> {
  const rows = await db
    .select({
      id: collections.id,
      collection_title: collections.title,
      collection_description: collections.description,
      subject: collections.subject,
      videos: sql<Array<{ title: string; description: string | null }>>`COALESCE(
        jsonb_agg(
          DISTINCT jsonb_build_object(
            'title', ${videos.title},
            'description', ${videos.description}
          )
        ) FILTER (WHERE ${videos.id} IS NOT NULL),
        '[]'::jsonb
      )`,
    })
    .from(collections)
    .leftJoin(videos, eq(collections.id, videos.collectionId))
    .where(eq(collections.userId, userId))
    .groupBy(collections.id, collections.title, collections.description, collections.subject)
    .orderBy(desc(collections.lastActivity));

  return rows as CollectionWithVideos[];
}

/**
 * Get today's cached recommendations for a user
 * Returns null if no recommendations exist for today
 */
export async function getTodaysRecommendations(userId: string) {
  const [row] = await db
    .select({
      recommendations: userRecommendations.recommendations,
    })
    .from(userRecommendations)
    .where(
      and(
        eq(userRecommendations.userId, userId),
        sql`${userRecommendations.createdAt} = CURRENT_DATE`
      )
    )
    .limit(1);

  return row?.recommendations || null;
}

/**
 * Save new recommendations and delete old ones for this user
 */
export async function saveRecommendations(userId: string, recommendations: any[]) {
  // Delete old recommendations for this user
  await db
    .delete(userRecommendations)
    .where(eq(userRecommendations.userId, userId));

  // Insert new recommendations
  await db
    .insert(userRecommendations)
    .values({
      userId,
      recommendations,
      createdAt: sql`CURRENT_DATE`,
    });
}

/**
 * Calculate user's current streak based on video completions
 * A streak is maintained by completing at least one video per day
 * @param userId User ID (internal UUID)
 * @returns Number of consecutive days with video completions (including today)
 */
export async function calculateUserStreak(userId: string): Promise<number> {
  // Get all distinct dates when user completed videos
  const rows = await db
    .select({
      activityDate: sql<string>`DISTINCT DATE(${videos.updatedAt})`,
    })
    .from(videos)
    .where(
      and(
        eq(videos.userId, userId),
        eq(videos.completed, true)
      )
    )
    .orderBy(sql`DATE(${videos.updatedAt}) DESC`);

  if (rows.length === 0) {
    return 0; // No videos completed
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mostRecentActivity = new Date(rows[0].activityDate);
  mostRecentActivity.setHours(0, 0, 0, 0);

  // Calculate days since last activity
  const daysSinceLastActivity = Math.floor(
    (today.getTime() - mostRecentActivity.getTime()) / (1000 * 60 * 60 * 24)
  );

  // If last activity was 2+ days ago, streak is broken
  if (daysSinceLastActivity > 1) {
    return 0;
  }

  // Start counting from the most recent activity
  // This gives users a grace period if last activity was yesterday
  let streak = 0;
  let expectedDate = new Date(mostRecentActivity);

  for (let i = 0; i < rows.length; i++) {
    const activityDate = new Date(rows[i].activityDate);
    activityDate.setHours(0, 0, 0, 0);

    const daysDifference = Math.floor(
      (expectedDate.getTime() - activityDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysDifference === 0) {
      streak++;
      // Move expected date back by 1 day for next iteration
      expectedDate.setDate(expectedDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Get user by internal UUID with video count
 */
export async function getUser(userId: string): Promise<User | null> {
  const [row] = await db
    .select({
      id: users.id,
      clerkId: users.clerkId,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      subscription: users.subscription,
      status: users.status,
      lemonsqueezyCustomerId: users.lemonsqueezyCustomerId,
      trialEndsAt: users.trialEndsAt,
      createdAt: users.createdAt,
      videosAdded: sql<number>`COUNT(${videos.id})::integer`,
    })
    .from(users)
    .leftJoin(videos, eq(users.id, videos.userId))
    .where(eq(users.id, userId))
    .groupBy(
      users.id, users.clerkId, users.email, users.firstName, users.lastName,
      users.subscription, users.status, users.lemonsqueezyCustomerId, users.trialEndsAt, users.createdAt
    );

  if (!row) {
    return null;
  }

  // Calculate user streak
  const streak = await calculateUserStreak(row.id);

  const trialEndsAt = row.trialEndsAt instanceof Date ? row.trialEndsAt.toISOString() : null;
  const isOnTrial = trialEndsAt !== null
    && new Date(trialEndsAt) > new Date()
    && row.subscription === 'pro'
    && row.status === 'active';

  return {
    id: row.id,
    clerkId: row.clerkId,
    firstName: row.firstName ?? '',
    lastName: row.lastName ?? '',
    email: row.email ?? '',
    created_at: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    subscription: row.subscription as 'free' | 'pro',
    status: row.status ?? 'active',
    lemonsqueezy_customer_id: row.lemonsqueezyCustomerId || null,
    videosAdded: row.videosAdded || 0,
    streak,
    trialEndsAt,
    isOnTrial,
  };
}

/**
 * Create user subscription - links LemonSqueezy customer ID and activates pro subscription
 * @param userId Internal user UUID (from custom_data in checkout)
 * @param lemonSqueezyCustomerId LemonSqueezy customer ID
 */
export async function createUserSubscription(
  userId: string,
  lemonSqueezyCustomerId: string,
  trialEndsAt: Date | null = null
) {
  return await db
    .update(users)
    .set({
      lemonsqueezyCustomerId: lemonSqueezyCustomerId,
      subscription: 'pro',
      status: 'active',
      trialEndsAt: trialEndsAt,
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      lemonsqueezyCustomerId: users.lemonsqueezyCustomerId,
      subscription: users.subscription,
      status: users.status,
      trialEndsAt: users.trialEndsAt,
    });
}

/**
 * Update user subscription status
 * @param lemonSqueezyCustomerId LemonSqueezy customer ID to identify user
 * @param subscription Subscription tier ('free' or 'pro')
 * @param status Subscription status ('active', 'cancelled', or 'inactive')
 */
export async function updateUserSubscription(
  lemonSqueezyCustomerId: string,
  subscription: 'free' | 'pro',
  status: 'active' | 'cancelled' | 'inactive'
) {
  return await db
    .update(users)
    .set({
      subscription,
      status,
    })
    .where(eq(users.lemonsqueezyCustomerId, lemonSqueezyCustomerId))
    .returning({
      id: users.id,
      subscription: users.subscription,
      status: users.status,
    });
}

/**
 * Get monthly learning hours by collection
 * Returns total hours and breakdown by collection for current month
 */
export async function getMonthlyLearningHours(userId: string): Promise<MonthlyLearningHours> {
  const rows = await db
    .select({
      id: collections.id,
      collectionName: collections.title,
      subject: collections.subject,
      videoCount: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
      hours: sql<string>`COALESCE(SUM(${videos.watchProgress}) / 3600.0, 0)::numeric(10,1)`,
    })
    .from(collections)
    .innerJoin(videos, eq(collections.id, videos.collectionId))
    .where(
      and(
        eq(collections.userId, userId),
        sql`${videos.updatedAt} >= date_trunc('month', CURRENT_DATE)`,
        sql`${videos.watchProgress} > 0`
      )
    )
    .groupBy(collections.id, collections.title, collections.subject)
    .orderBy(sql`COALESCE(SUM(${videos.watchProgress}) / 3600.0, 0) DESC`);

  const collectionsList: LearningHourItem[] = rows.map(row => ({
    id: row.id,
    collectionName: row.collectionName ?? '',
    subject: row.subject ?? '',
    videoCount: row.videoCount,
    hours: parseFloat(row.hours)
  }));

  const totalHours = collectionsList.reduce((sum, item) => sum + item.hours, 0);

  return {
    totalHours: Math.round(totalHours * 10) / 10, // Round to 1 decimal
    collections: collectionsList
  };
}
