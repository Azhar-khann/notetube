import { db } from '../../db';
import { messages, videos } from '../../db/schema';
import { eq, and, or, lt, desc, asc, sql } from 'drizzle-orm';
import type { Message, MessageRow } from './types';

/**
 * Get messages for video with cursor pagination (timestamp-based)
 * - lastId undefined: fetch newest 10 messages (ASC order for display)
 * - lastId provided: fetch 10 messages older than that message (ASC order)
 */
export async function getMessagesByVideo(
  videoId: string,
  userId: string,
  lastId?: string
): Promise<Message[]> {
  if (!lastId) {
    // Fetch newest 10 messages via subquery, return in ascending order
    const subq = db
      .select({
        id: messages.id,
        isUserMessage: messages.isUserMessage,
        message: messages.message,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .innerJoin(videos, eq(videos.id, messages.videoId))
      .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(10)
      .as('sub');

    const rows = await db
      .select()
      .from(subq)
      .orderBy(asc(subq.createdAt), asc(subq.id));

    return rows.map((row) => ({
      id: row.id,
      isUserMessage: row.isUserMessage,
      message: row.message,
    }));
  } else {
    // Get the timestamp of lastId for cursor comparison
    const [lastMsg] = await db
      .select({ createdAt: messages.createdAt })
      .from(messages)
      .where(eq(messages.id, lastId));

    if (!lastMsg) return [];

    const lastTimestamp = lastMsg.createdAt;

    // Fetch 10 messages older than lastId
    const rows = await db
      .select({
        id: messages.id,
        isUserMessage: messages.isUserMessage,
        message: messages.message,
      })
      .from(messages)
      .innerJoin(videos, eq(videos.id, messages.videoId))
      .where(
        and(
          eq(videos.id, videoId),
          eq(videos.userId, userId),
          or(
            lt(messages.createdAt, lastTimestamp!),
            and(eq(messages.createdAt, lastTimestamp!), lt(messages.id, lastId))
          )
        )
      )
      .orderBy(asc(messages.createdAt), asc(messages.id))
      .limit(10);

    return rows.map((row) => ({
      id: row.id,
      isUserMessage: row.isUserMessage,
      message: row.message,
    }));
  }
}

/**
 * Get recent messages for LLM context (last N messages)
 * Returns in chronological order (oldest first)
 */
export async function getRecentMessages(
  videoId: string,
  userId: string,
  limit: number = 10
): Promise<Message[]> {
  const rows = await db
    .select({
      id: messages.id,
      isUserMessage: messages.isUserMessage,
      message: messages.message,
    })
    .from(messages)
    .innerJoin(videos, eq(videos.id, messages.videoId))
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(limit);

  return rows.reverse(); // Oldest first for LLM context
}

/**
 * Create a message
 */
export async function createMessage(
  videoId: string,
  message: string,
  isUserMessage: boolean
): Promise<MessageRow> {
  const [row] = await db
    .insert(messages)
    .values({ videoId, message, isUserMessage })
    .returning({
      id: messages.id,
      videoId: messages.videoId,
      message: messages.message,
      isUserMessage: messages.isUserMessage,
      createdAt: messages.createdAt,
    });

  return row as MessageRow;
}

/**
 * Verify user owns the video
 */
export async function verifyVideoOwnership(
  videoId: string,
  userId: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
    .limit(1);

  return !!row;
}
