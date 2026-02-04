import { db } from '../../db';
import { videos, breakdowns } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type {
  Breakdown,
  VideoBreakdown,
  Chapter,
  VideoBreakdownData,
  MainTopic,
  KeyTakeaway,
  ConceptMapData
} from './types';

/**
 * Get video breakdown data (source VideoBreakdown) for processing
 * Verifies user ownership
 */
export async function getVideoBreakdownData(
  videoId: string,
  userId: string
): Promise<VideoBreakdownData | null> {
  const [row] = await db
    .select({
      title: videos.title,
      duration: videos.duration,
      breakdown: videos.breakdown,
    })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!row) return null;

  return {
    title: row.title,
    duration: row.duration,
    breakdown: row.breakdown as VideoBreakdown | null,
  };
}

/**
 * Get cached breakdown if exists
 * Returns null if not cached
 */
export async function getBreakdown(
  videoId: string,
  userId: string
): Promise<Breakdown | null> {
  const [row] = await db
    .select({
      title: breakdowns.title,
      videoDuration: breakdowns.videoDuration,
      overview: breakdowns.overview,
      mainTopics: breakdowns.mainTopics,
      keyTakeaways: breakdowns.keyTakeaways,
      conceptMap: breakdowns.conceptMap,
    })
    .from(breakdowns)
    .where(and(eq(breakdowns.videoId, videoId), eq(breakdowns.userId, userId)));

  if (!row) return null;

  return {
    title: row.title,
    videoDuration: row.videoDuration,
    overview: row.overview,
    mainTopics: row.mainTopics as MainTopic[],
    keyTakeaways: row.keyTakeaways as KeyTakeaway[],
    conceptMap: row.conceptMap as ConceptMapData,
  };
}

/**
 * Save or update breakdown in database
 * Uses UPSERT pattern
 */
export async function saveBreakdown(
  videoId: string,
  userId: string,
  breakdown: Breakdown
): Promise<void> {
  await db
    .insert(breakdowns)
    .values({
      videoId,
      userId,
      title: breakdown.title,
      videoDuration: breakdown.videoDuration,
      overview: breakdown.overview,
      mainTopics: breakdown.mainTopics,
      keyTakeaways: breakdown.keyTakeaways,
      conceptMap: breakdown.conceptMap,
    })
    .onConflictDoUpdate({
      target: [breakdowns.userId, breakdowns.videoId],
      set: {
        title: breakdown.title,
        videoDuration: breakdown.videoDuration,
        overview: breakdown.overview,
        mainTopics: breakdown.mainTopics,
        keyTakeaways: breakdown.keyTakeaways,
        conceptMap: breakdown.conceptMap,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

/**
 * Get chapter for a specific subtopic (for details generation)
 * Verifies user ownership and finds chapter by UUID
 */
export async function getChapterForSubtopic(
  videoId: string,
  subtopicId: string,
  userId: string
): Promise<Chapter | null> {
  const [row] = await db
    .select({ breakdown: videos.breakdown })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!row || !row.breakdown) return null;

  const videoBreakdown = row.breakdown as VideoBreakdown;

  // Find chapter by UUID
  for (const topic of videoBreakdown.topics) {
    const chapter = topic.chapters.find((ch) => ch.id === subtopicId);
    if (chapter) return chapter;
  }

  return null;
}

/**
 * Get subtopic details if already cached
 * Returns null if not cached
 */
export async function getSubtopicDetails(
  videoId: string,
  subtopicId: string,
  userId: string
): Promise<string | null> {
  const [row] = await db
    .select({ mainTopics: breakdowns.mainTopics })
    .from(breakdowns)
    .where(and(eq(breakdowns.videoId, videoId), eq(breakdowns.userId, userId)));

  if (!row) return null;

  const mainTopics = row.mainTopics as MainTopic[];

  // Find subtopic by UUID
  for (const topic of mainTopics) {
    const subtopic = topic.subtopics.find((s) => s.id === subtopicId);
    if (subtopic) return subtopic.details || null;
  }

  return null;
}

/**
 * Save generated subtopic details
 * Updates the specific subtopic in main_topics JSONB
 */
export async function saveSubtopicDetails(
  videoId: string,
  subtopicId: string,
  details: string,
  userId: string
): Promise<void> {
  // Fetch current main_topics
  const [row] = await db
    .select({ mainTopics: breakdowns.mainTopics })
    .from(breakdowns)
    .where(and(eq(breakdowns.videoId, videoId), eq(breakdowns.userId, userId)));

  if (!row) throw new Error('Breakdown not found');

  const mainTopics = row.mainTopics as MainTopic[];

  // Find and update subtopic by UUID
  let found = false;
  for (const topic of mainTopics) {
    const subtopic = topic.subtopics.find((s) => s.id === subtopicId);
    if (subtopic) {
      subtopic.details = details;
      found = true;
      break;
    }
  }

  if (!found) throw new Error('Subtopic not found');

  // Save back to database
  await db
    .update(breakdowns)
    .set({ mainTopics, updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(and(eq(breakdowns.videoId, videoId), eq(breakdowns.userId, userId)));
}

/**
 * Delete breakdown (optional, for future regeneration)
 */
export async function deleteBreakdown(videoId: string): Promise<void> {
  await db.delete(breakdowns).where(eq(breakdowns.videoId, videoId));
}
