import { db } from '../../db';
import { videos, breakdowns, quiz } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type { Quiz, VideoBreakdownData, QuizTopic } from './types';
import type { VideoBreakdown } from '../videos/types';

/**
 * Get video breakdown data (source VideoBreakdown) for quiz generation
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
 * Get enhanced title from breakdowns table if exists
 * Used to reuse breakdown title for quiz
 */
export async function getBreakdownTitle(
  videoId: string,
  userId: string
): Promise<string | null> {
  const [row] = await db
    .select({ title: breakdowns.title })
    .from(breakdowns)
    .where(and(eq(breakdowns.videoId, videoId), eq(breakdowns.userId, userId)));

  return row?.title ?? null;
}

/**
 * Get cached quiz if exists
 * Returns null if not cached
 */
export async function getQuiz(
  videoId: string,
  userId: string
): Promise<Quiz | null> {
  const [row] = await db
    .select({
      title: quiz.title,
      topics: quiz.topics,
      isSubmitted: quiz.isSubmitted,
      score: quiz.score,
    })
    .from(quiz)
    .where(and(eq(quiz.videoId, videoId), eq(quiz.userId, userId)));

  if (!row) return null;

  return {
    title: row.title,
    topics: row.topics as QuizTopic[],
    isSubmitted: row.isSubmitted ?? false,
    score: row.score ?? 0,
  };
}

/**
 * Save or update quiz in database
 * Uses UPSERT pattern (ON CONFLICT)
 */
export async function saveQuiz(
  videoId: string,
  userId: string,
  quizData: Quiz
): Promise<void> {
  await db
    .insert(quiz)
    .values({
      videoId,
      userId,
      title: quizData.title,
      topics: quizData.topics,
      isSubmitted: quizData.isSubmitted,
      score: quizData.score,
    })
    .onConflictDoUpdate({
      target: [quiz.userId, quiz.videoId],
      set: {
        title: quizData.title,
        topics: quizData.topics,
        isSubmitted: quizData.isSubmitted,
        score: quizData.score,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

/**
 * Update quiz submission state only
 * Used after user submits answers
 */
export async function updateQuizSubmission(
  videoId: string,
  userId: string,
  quizData: Quiz
): Promise<void> {
  await db
    .update(quiz)
    .set({
      topics: quizData.topics,
      isSubmitted: quizData.isSubmitted,
      score: quizData.score,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(quiz.videoId, videoId), eq(quiz.userId, userId)));
}
