import { db } from '../../db';
import { videos, notes } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type { Note, VideoData } from './types';

/**
 * Verify video exists and belongs to user
 * Returns video data including youtube_video_id for response
 */
export async function getVideoData(
  videoId: string,
  userId: string
): Promise<VideoData | null> {
  const [row] = await db
    .select({
      id: videos.id,
      youtube_video_id: videos.youtubeVideoId,
    })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

  return row ?? null;
}

/**
 * Get notes for a video
 * Returns null if no notes exist yet
 */
export async function getNotes(
  videoId: string,
  userId: string
): Promise<Note | null> {
  const [row] = await db
    .select({
      id: notes.id,
      content: notes.content,
      contentHtml: notes.contentHtml,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .where(and(eq(notes.videoId, videoId), eq(notes.userId, userId)));

  if (!row) return null;

  return {
    id: row.id,
    content: row.content,
    contentHtml: row.contentHtml ?? undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
  };
}

/**
 * Save or update notes (UPSERT pattern)
 * Creates new note if doesn't exist, updates if exists
 */
export async function saveNotes(
  videoId: string,
  userId: string,
  content: any,
  contentHtml?: string
): Promise<Note> {
  const [row] = await db
    .insert(notes)
    .values({
      videoId,
      userId,
      content: content ?? null,
      contentHtml: contentHtml || null,
    })
    .onConflictDoUpdate({
      target: [notes.userId, notes.videoId],
      set: {
        content: content ?? null,
        contentHtml: contentHtml || null,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    })
    .returning({
      id: notes.id,
      content: notes.content,
      contentHtml: notes.contentHtml,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
    });

  return {
    id: row.id,
    content: row.content,
    contentHtml: row.contentHtml ?? undefined,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
  };
}
