import { db } from '../../db';
import { timestampNotes, videos } from '../../db/schema';
import { eq, and, asc, sql } from 'drizzle-orm';
import { TimestampNoteResponse } from './types';

/**
 * Get all timestamp notes for a video
 * Verifies user owns the video before returning notes
 */
export async function getTimestampNotesByVideo(
  videoId: string,
  userId: string
): Promise<TimestampNoteResponse[]> {
  const rows = await db
    .select({
      id: timestampNotes.id,
      videoId: timestampNotes.videoId,
      timestamp: timestampNotes.timestamp,
      note: timestampNotes.note,
      createdAt: timestampNotes.createdAt,
    })
    .from(timestampNotes)
    .innerJoin(videos, eq(timestampNotes.videoId, videos.id))
    .where(and(eq(timestampNotes.videoId, videoId), eq(videos.userId, userId)))
    .orderBy(asc(timestampNotes.createdAt));

  return rows.map((row) => ({
    id: row.id,
    videoId: row.videoId,
    timestamp: row.timestamp,
    note: row.note,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  }));
}

/**
 * Create a new timestamp note for a video
 * Verifies user owns the video before creating note
 */
export async function createTimestampNote(
  videoId: string,
  userId: string,
  timestamp: number,
  note: string
): Promise<TimestampNoteResponse> {
  // First verify video exists and belongs to user
  const [video] = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  if (!video) {
    throw new Error('Video not found or unauthorized');
  }

  // Create the note
  const [row] = await db
    .insert(timestampNotes)
    .values({ videoId, userId, timestamp, note })
    .returning({
      id: timestampNotes.id,
      videoId: timestampNotes.videoId,
      timestamp: timestampNotes.timestamp,
      note: timestampNotes.note,
      createdAt: timestampNotes.createdAt,
    });

  return {
    id: row.id,
    videoId: row.videoId,
    timestamp: row.timestamp,
    note: row.note,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  };
}

/**
 * Update a timestamp note
 * Only allows updating if user owns the note
 */
export async function updateTimestampNote(
  noteId: string,
  userId: string,
  note: string
): Promise<boolean> {
  const result = await db
    .update(timestampNotes)
    .set({ note, updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(and(eq(timestampNotes.id, noteId), eq(timestampNotes.userId, userId)))
    .returning({ id: timestampNotes.id });

  return result.length > 0;
}

/**
 * Delete a timestamp note
 * Only allows deleting if user owns the note
 */
export async function deleteTimestampNote(
  noteId: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(timestampNotes)
    .where(and(eq(timestampNotes.id, noteId), eq(timestampNotes.userId, userId)))
    .returning({ id: timestampNotes.id });

  return result.length > 0;
}
