import { ChatOpenAI } from '@langchain/openai';
import { getBreakdownTitle } from '../db';
import { LLMQuizTitleSchema } from '../types';
import { escapeLatexForJson, fixLatexBackslashesInObject } from '../../../shared/utils/fixLatexBackslashes';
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
 * Uses gpt-4.1-mini for fast, consistent generation
 */
async function generateTitleFromLLM(
  videoTitle: string,
  overallSummary: string
): Promise<string> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
    temperature: 0.2 // Slightly creative but consistent
  });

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

  const response = await llm.invoke(prompt);
  const content = response.content.toString().trim();

  // Parse JSON (following pattern from breakdown)
  let parsedResponse;
  try {
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    let jsonString = jsonMatch ? jsonMatch[1] : content;

    if (!jsonMatch) {
      const firstBrace = jsonString.indexOf('{');
      const lastBrace = jsonString.lastIndexOf('}');

      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        jsonString = jsonString.substring(firstBrace, lastBrace + 1);
      }
    }

    jsonString = jsonString.trim();

    // Escape backslashes in LaTeX expressions only (preserves valid JSON escapes like \")
    jsonString = escapeLatexForJson(jsonString);

    parsedResponse = JSON.parse(jsonString);

    // Fix doubled backslashes in LaTeX expressions
    parsedResponse = fixLatexBackslashesInObject(parsedResponse);
  } catch (parseError) {
    logger.error('Failed to parse quiz title:', content);
    throw new Error('Failed to parse quiz title from LLM');
  }

  const validated = LLMQuizTitleSchema.parse(parsedResponse);

  logger.info(`[generateQuizTitle] Generated: "${validated.title}"`);

  return validated.title;
}
