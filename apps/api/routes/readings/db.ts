import { db } from '../../db';
import { videos, readings } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type { ReadingTopic, VideoBreakdownData, Reading } from './types';
import type { VideoBreakdown } from '../videos/types';

/**
 * Get video breakdown data for readings generation
 * Verifies user ownership
 */
export async function getVideoBreakdownData(
  videoId: string,
  userId: string
): Promise<VideoBreakdownData | null> {
  const [row] = await db
    .select({ title: videos.title, breakdown: videos.breakdown })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!row) return null;

  return {
    title: row.title,
    breakdown: row.breakdown as VideoBreakdown | null,
  };
}

/**
 * Get cached readings for a video
 * Returns null if not cached
 */
export async function getReadings(
  videoId: string,
  userId: string
): Promise<ReadingTopic[] | null> {
  const [row] = await db
    .select({ topics: readings.topics })
    .from(readings)
    .where(and(eq(readings.videoId, videoId), eq(readings.userId, userId)));

  if (!row) return null;

  return row.topics as ReadingTopic[];
}

/**
 * Save or update readings in database
 * Uses UPSERT pattern (ON CONFLICT)
 */
export async function saveReadings(
  videoId: string,
  userId: string,
  topics: ReadingTopic[]
): Promise<void> {
  await db
    .insert(readings)
    .values({ videoId, userId, topics })
    .onConflictDoUpdate({
      target: [readings.userId, readings.videoId],
      set: {
        topics,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

/**
 * Update a single reading's completion status
 * Fetches, modifies, and saves the topics array
 */
export async function updateReadingStatus(
  videoId: string,
  userId: string,
  readingId: number,
  completed: boolean
): Promise<ReadingTopic[] | null> {
  // First get current readings
  const [row] = await db
    .select({ topics: readings.topics })
    .from(readings)
    .where(and(eq(readings.videoId, videoId), eq(readings.userId, userId)));

  if (!row) return null;

  const topics = row.topics as ReadingTopic[];

  // Find and update the reading
  let found = false;
  for (const topic of topics) {
    for (const reading of topic.readings) {
      if (reading.id === readingId) {
        reading.completed = completed;
        found = true;
        break;
      }
    }
    if (found) break;
  }

  if (!found) return null;

  // Save updated topics
  await db
    .update(readings)
    .set({ topics, updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(and(eq(readings.videoId, videoId), eq(readings.userId, userId)));

  return topics;
}

/**
 * Find a single reading by ID from topics array
 * Used for returning the updated reading after status change
 */
export function findReadingById(
  topics: ReadingTopic[],
  readingId: number
): Reading | null {
  for (const topic of topics) {
    const reading = topic.readings.find(r => r.id === readingId);
    if (reading) {
      return reading;
    }
  }
  return null;
}
