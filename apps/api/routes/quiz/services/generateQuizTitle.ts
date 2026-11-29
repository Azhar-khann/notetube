import { generateStructured } from '../../../lib/llm';
import { getBreakdownTitle } from '../db';
import { LLMQuizTitleSchema } from '../types';
import logger from '../../../lib/logger';

/**
 * Generate or reuse quiz title
 *
 * Strategy:
 * 1. Check if breakdown has enhanced title (reuse if exists)
 * 2. Otherwise, generate new title from video metadata
 *
 * @param videoId Video ID to check for breakdown title
 * @param userId User ID for ownership validation
 * @param videoTitle Raw YouTube video title (fallback)
 * @param overallSummary Video breakdown summary (for generation)
 * @returns Quiz title (enhanced or generated)
 */
export async function generateOrReuseTitle(
  videoId: string,
  userId: string,
  videoTitle: string,
  overallSummary: string
): Promise<string> {
  // Try to reuse breakdown title first
  const breakdownTitle = await getBreakdownTitle(videoId, userId);

  if (breakdownTitle) {
    logger.info('[generateQuizTitle] Reusing breakdown title');
    return breakdownTitle;
  }

  // Generate new title from video metadata
  logger.info('[generateQuizTitle] Generating new title');
  return await generateTitleFromLLM(videoTitle, overallSummary);
}

/**
 * Generate quiz title using LLM
 * Model and sampling are configured centrally in lib/llm.ts (task: quizTitle).
 */
async function generateTitleFromLLM(
  videoTitle: string,
  overallSummary: string
): Promise<string> {

  // Limit summary context to first 500 chars
  const summaryExcerpt = overallSummary.slice(0, 500);

  const prompt = `You are a quiz title generator. Create a short, engaging quiz title.

VIDEO TITLE: "${videoTitle}"

SUMMARY: ${summaryExcerpt}

Generate a concise quiz title (5-10 words) that captures the essence of this content.

Examples:
- "Linear Algebra Fundamentals"
- "Introduction to Data Structures"
- "React Hooks Deep Dive"

RETURN ONLY JSON:
{
  "title": "Generated title here"
}`;

  const validated = await generateStructured('quizTitle', LLMQuizTitleSchema, prompt, { name: 'quiz_title' });

  logger.info(`[generateQuizTitle] Generated: "${validated.title}"`);

  return validated.title;
}
