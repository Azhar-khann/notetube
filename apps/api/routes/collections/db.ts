import { db } from '../../db';
import { collections, videos, quiz } from '../../db/schema';
import { eq, and, asc, desc, gt, sql } from 'drizzle-orm';
import type { CollectionResponse, Collection, Video } from './types';

/**
 * Update an existing collection
 */
export async function updateCollection(
  collectionId: string,
  userId: string,
  title?: string,
  description?: string
): Promise<CollectionResponse | null> {
  const [row] = await db
    .update(collections)
    .set({
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .returning({
      id: collections.id,
      title: collections.title,
      description: collections.description,
      subject: collections.subject,
      categoryId: collections.categoryId,
      lastActivity: collections.lastActivity,
      createdAt: collections.createdAt,
      updatedAt: collections.updatedAt,
    });

  if (!row) return null;

  return {
    id: row.id,
    title: row.title ?? '',
    description: row.description ?? '',
    subject: row.subject ?? '',
    categoryId: row.categoryId,
    lastActivity: row.lastActivity instanceof Date ? row.lastActivity.toISOString() : String(row.lastActivity ?? ''),
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Delete a collection and all associated data (videos, quiz, etc.)
 */
export async function deleteCollection(
  collectionId: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .returning({ id: collections.id });

  return result.length > 0;
}

/**
 * Get collection by ID with full details including video stats
 */
export async function getCollectionById(
  collectionId: string,
  userId: string
): Promise<Collection | null> {
  const [row] = await db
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
      overallQuizScore: sql<number | null>`CASE
        WHEN COUNT(DISTINCT CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.videoId} END) > 0
        THEN (
          SUM(CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.score} ELSE 0 END)::float /
          SUM(CASE WHEN ${quiz.isSubmitted} = true THEN (SELECT SUM(jsonb_array_length(t->'questions')) FROM jsonb_array_elements(${quiz.topics}::jsonb) AS t) ELSE 0 END)::float * 100
        )::integer
        ELSE NULL
      END`,
    })
    .from(collections)
    .leftJoin(videos, eq(collections.id, videos.collectionId))
    .leftJoin(quiz, eq(videos.id, quiz.videoId))
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .groupBy(collections.id, collections.title, collections.description, collections.subject, collections.lastActivity);

  if (!row) return null;

  // Get the last watched video for this collection
  const [lastVideo] = await db
    .select({
      id: videos.id,
      title: videos.title,
      duration: videos.duration,
      watchProgress: videos.watchProgress,
    })
    .from(videos)
    .where(and(eq(videos.collectionId, collectionId), gt(videos.watchProgress, 0)))
    .orderBy(desc(videos.updatedAt))
    .limit(1);

  return {
    id: row.id,
    title: row.title ?? '',
    description: row.description ?? '',
    subject: row.subject ?? '',
    videoCount: row.videoCount,
    completedVideos: row.completedVideos,
    overallQuizScore: row.overallQuizScore ?? undefined,
    quizzesCompleted: row.quizzesCompleted,
    totalQuizzes: row.totalQuizzes,
    lastActivity: row.lastActivity instanceof Date ? row.lastActivity.toISOString() : String(row.lastActivity ?? ''),
    lastWatchedVideo: lastVideo ? {
      id: lastVideo.id,
      title: lastVideo.title,
      duration: lastVideo.duration,
      watchProgress: lastVideo.watchProgress,
    } : undefined,
  };
}

/**
 * Get the count of videos for a user
 */
export async function getUserVideoCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`COUNT(*)::integer` })
    .from(videos)
    .where(eq(videos.userId, userId));

  return row.count;
}

/**
 * Get all videos in a collection
 */
export async function getCollectionVideos(
  collectionId: string,
  userId: string
): Promise<Video[]> {
  // First verify collection ownership
  const [check] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));

  if (!check) return [];

  // Get all videos in the collection
  const rows = await db
    .select({
      id: videos.id,
      title: videos.title,
      description: videos.description,
      duration: videos.duration,
      youtubeId: videos.youtubeVideoId,
      completed: videos.completed,
      watchProgress: videos.watchProgress,
      processed: sql<boolean>`CASE WHEN ${videos.status} = 'processed' THEN true ELSE false END`,
    })
    .from(videos)
    .where(eq(videos.collectionId, collectionId))
    .orderBy(asc(videos.createdAt));

  return rows.map(row => ({
    id: row.id,
    title: row.title,
    description: row.description || '',
    duration: row.duration,
    youtubeId: row.youtubeId,
    completed: row.completed,
    watchProgress: row.watchProgress,
    processed: row.processed,
  }));
}
