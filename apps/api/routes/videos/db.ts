import { db } from '../../db';
import { videos, collections, categories } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type { Video, VideoBreakdown, Topic } from './types';

/**
 * Get the count of videos for a user (used by the optional per-user video cap)
 */
export async function getUserVideoCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`COUNT(*)::integer` })
    .from(videos)
    .where(eq(videos.userId, userId));

  return row.count;
}

/**
 * Check if a video with the same YouTube ID already exists for this user
 */
export async function checkVideoExists(
  userId: string,
  youtubeVideoId: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(eq(videos.userId, userId), eq(videos.youtubeVideoId, youtubeVideoId)))
    .limit(1);

  return !!row;
}

/**
 * Get or create the "Uncategorised" category for a user
 * Uses gray color #9CA3AF
 */
export async function getOrCreateUncategorisedCategory(
  userId: string
): Promise<string> {
  // First, try to find existing Uncategorised category
  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.name, 'Uncategorised')))
    .limit(1);

  if (existing) return existing.id;

  // Create new Uncategorised category
  const [created] = await db
    .insert(categories)
    .values({
      userId,
      name: 'Uncategorised',
      description: 'Default category for new collections. Feel free to rename this category and update its description to match the type of content you plan to organize here.',
      color: '#9CA3AF',
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: categories.id });

  return created.id;
}

/**
 * Create a new collection for a video
 */
export async function createVideoCollection(
  userId: string,
  categoryId: string,
  title: string,
  description: string,
  subject: string
): Promise<string> {
  const [row] = await db
    .insert(collections)
    .values({
      userId,
      categoryId,
      title,
      description,
      subject,
      lastActivity: sql`CURRENT_TIMESTAMP`,
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: collections.id });

  return row.id;
}

/**
 * Verify that a collection belongs to the user
 */
export async function verifyCollectionOwnership(
  userId: string,
  collectionId: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .limit(1);

  return !!row;
}

/**
 * Create a new video with complete data (after all LLM processing)
 */
export async function createVideo(
  userId: string,
  collectionId: string,
  youtubeVideoId: string,
  title: string,
  description: string,
  duration: number,
  breakdown: VideoBreakdown,
  topics: Topic[]
): Promise<string> {
  const [row] = await db
    .insert(videos)
    .values({
      userId,
      collectionId,
      youtubeVideoId,
      title,
      description,
      duration,
      watchProgress: 0,
      completed: false,
      breakdown,
      topics,
      status: 'processed',
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: videos.id });

  return row.id;
}

/**
 * Update video watch progress and completion status
 * Progress can only move forward (cannot be reduced)
 * Completion is calculated server-side: video is complete when progress >= 95% of duration
 */
export async function updateVideoProgress(
  videoId: string,
  userId: string,
  progress: number,
  duration: number
): Promise<boolean> {
  // Server-side completion: 95% threshold (matches goals module logic)
  const isCompleted = duration > 0 && progress / duration >= 0.95;

  const result = await db
    .update(videos)
    .set({
      watchProgress: sql`GREATEST(${videos.watchProgress}, ${progress})`,
      completed: isCompleted,
      ...(isCompleted ? { completedAt: sql`COALESCE(${videos.completedAt}, CURRENT_TIMESTAMP)` } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
    .returning({ id: videos.id });

  return result.length > 0;
}

/**
 * Create a new video WITHOUT breakdown (for playlist lazy-loading)
 * Stores video metadata only, breakdown will be generated on-demand
 */
export async function createVideoWithoutBreakdown(
  userId: string,
  collectionId: string,
  youtubeVideoId: string,
  title: string,
  duration: number
): Promise<string> {
  const [row] = await db
    .insert(videos)
    .values({
      userId,
      collectionId,
      youtubeVideoId,
      title,
      description: '',
      duration,
      watchProgress: 0,
      completed: false,
      breakdown: null,
      status: 'unprocessed',
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: videos.id });

  return row.id;
}

/**
 * Update a video with breakdown data (for on-demand processing)
 * Updates an existing video record with AI-generated processing data
 */
export async function updateVideoWithBreakdown(
  videoId: string,
  description: string,
  breakdown: VideoBreakdown,
  topics: Topic[]
): Promise<void> {
  await db
    .update(videos)
    .set({
      description,
      breakdown,
      topics,
      status: 'processed',
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(videos.id, videoId));
}

/**
 * Update the last_activity timestamp for a collection
 */
export async function updateCollectionActivity(
  collectionId: string
): Promise<void> {
  await db
    .update(collections)
    .set({ lastActivity: sql`CURRENT_TIMESTAMP` })
    .where(eq(collections.id, collectionId));
}

/**
 * Get a single video by ID with ownership verification
 */
export async function getVideoById(
  videoId: string,
  userId: string
): Promise<Video | null> {
  const [row] = await db
    .select({
      id: videos.id,
      youtubeId: videos.youtubeVideoId,
      title: videos.title,
      description: videos.description,
      duration: videos.duration,
      watchProgress: videos.watchProgress,
      completed: videos.completed,
      topics: videos.topics,
      status: videos.status,
    })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    duration: row.duration,
    youtubeId: row.youtubeId,
    completed: row.completed,
    watchProgress: row.watchProgress,
    topics: (row.topics as Topic[]) || [],
    status: row.status as Video['status'],
  };
}

/**
 * Get video with metadata including processing status
 * Returns all video fields including breakdown for checking if video is processed
 * Used for on-demand processing and progress update validation
 */
export async function getVideoWithMetadata(
  videoId: string,
  userId: string
): Promise<{
  id: string;
  youtubeId: string;
  collectionId: string;
  breakdown: VideoBreakdown | null;
  topics: Topic[] | null;
  title: string;
  description: string;
  duration: number;
  watchProgress: number;
  completed: boolean;
  status: string;
} | null> {
  const [row] = await db
    .select({
      id: videos.id,
      youtubeId: videos.youtubeVideoId,
      collectionId: videos.collectionId,
      title: videos.title,
      description: videos.description,
      duration: videos.duration,
      watchProgress: videos.watchProgress,
      completed: videos.completed,
      breakdown: videos.breakdown,
      topics: videos.topics,
      status: videos.status,
    })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!row) return null;

  return {
    id: row.id,
    youtubeId: row.youtubeId,
    collectionId: row.collectionId,
    title: row.title,
    description: row.description ?? '',
    duration: row.duration,
    watchProgress: row.watchProgress,
    completed: row.completed,
    breakdown: row.breakdown as VideoBreakdown | null,
    topics: row.topics as Topic[] | null,
    status: row.status,
  };
}

/**
 * Update the status of a video
 */
export async function updateVideoStatus(
  videoId: string,
  status: 'unprocessed' | 'processing' | 'processed'
): Promise<void> {
  await db
    .update(videos)
    .set({
      status,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(videos.id, videoId));
}
