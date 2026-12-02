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

/**
 * Get user statistics including collections, videos, completed videos, and watch time
 */
export async function getUserStats(userId: string): Promise<UserStatsQueryResult> {
  const [row] = await db
    .select({
      totalCollections: sql<number>`COUNT(DISTINCT ${collections.id})::integer`,
      totalVideos: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
      completedVideos: sql<number>`COUNT(DISTINCT CASE WHEN ${videos.completed} = true THEN ${videos.id} END)::integer`,
      // A subquery: summed over the joins below, each video would count once per collection and goal.
      totalWatchTime: sql<number>`(SELECT COALESCE(SUM(v.duration), 0) / 60 FROM videos v WHERE v.user_id = ${users.id} AND v.completed = true)::integer`,
      totalGoals: sql<number>`COUNT(DISTINCT ${goals.id})::integer`,
      // Achieved = every video in the goal is completed, as the goals page works it out
      // (goals.completed is never set by the app).
      completedGoals: sql<number>`(
        SELECT COUNT(*) FROM goals g
        WHERE g.user_id = ${users.id}
          AND EXISTS (SELECT 1 FROM goal_videos gv WHERE gv.goal_id = g.id)
          AND NOT EXISTS (
            SELECT 1 FROM goal_videos gv JOIN videos v ON v.id = gv.video_id
            WHERE gv.goal_id = g.id AND v.completed = false
          )
      )::integer`,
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
          SUM(CASE WHEN ${quiz.isSubmitted} = true THEN (SELECT SUM(jsonb_array_length(t->'questions')) FROM jsonb_array_elements(${quiz.topics}::jsonb) AS t) ELSE 0 END)::float * 100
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
 * Get learning activity for the last 7 days, today included: videos completed per day.
 * Days are the database's dates, so "today" here matches CURRENT_DATE.
 */
export async function getWeeklyActivity(userId: string): Promise<WeeklyActivityQueryResult> {
  const [{ today }] = await db
    .select({ today: sql<string>`CURRENT_DATE::text` })
    .from(users)
    .where(eq(users.id, userId));

  const days = await db
    .select({
      date: sql<string>`DATE(${videos.completedAt})::text`,
      videosCompleted: sql<number>`COUNT(${videos.id})::integer`,
    })
    .from(videos)
    .where(
      and(
        eq(videos.userId, userId),
        eq(videos.completed, true),
        sql`${videos.completedAt} >= CURRENT_DATE - interval '6 days'`,
        sql`${videos.completedAt} < CURRENT_DATE + interval '1 day'`
      )
    )
    .groupBy(sql`DATE(${videos.completedAt})`);

  return { today, days };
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

/** The most recently saved recommendations, whatever their date (used by the read-only demo). */
export async function getLatestRecommendations(userId: string) {
  const [row] = await db
    .select({ recommendations: userRecommendations.recommendations })
    .from(userRecommendations)
    .where(eq(userRecommendations.userId, userId))
    .orderBy(desc(userRecommendations.createdAt))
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
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      createdAt: users.createdAt,
      videosAdded: sql<number>`COUNT(${videos.id})::integer`,
    })
    .from(users)
    .leftJoin(videos, eq(users.id, videos.userId))
    .where(eq(users.id, userId))
    .groupBy(
      users.id, users.email, users.firstName, users.lastName,
      users.createdAt
    );

  if (!row) {
    return null;
  }

  // Calculate user streak
  const streak = await calculateUserStreak(row.id);


  return {
    id: row.id,
    firstName: row.firstName ?? '',
    lastName: row.lastName ?? '',
    email: row.email ?? '',
    created_at: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    videosAdded: row.videosAdded || 0,
    streak,
  };
}

/**
 * Learning hours in the last 30 days, today included, by collection: the watch progress of the
 * videos last watched in that window. A rolling window like the weekly chart's (not the calendar
 * month, which is nearly empty in its first days), with days as the database's dates.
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
        sql`${videos.updatedAt} >= CURRENT_DATE - interval '29 days'`,
        sql`${videos.updatedAt} < CURRENT_DATE + interval '1 day'`,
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
