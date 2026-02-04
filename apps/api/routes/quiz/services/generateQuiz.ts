import type { VideoBreakdown, Quiz } from '../types';
import { generateOrReuseTitle } from './generateQuizTitle';
import { generateTopicQuestions } from './generateTopicQuestions';
import logger from '../../../lib/logger';

/**
 * Generate complete quiz with LLM using parallel processing
 *
 * Parallelization strategy (following breakdown pattern):
 * 1. Phase 0: Generate/reuse title (sequential, 1-3 seconds)
 * 2. Phase 1: Generate questions for all topics in parallel (5-10 seconds)
 * 3. Phase 2: Assign sequential question IDs (<1ms)
 *
 * @param videoTitle Video title for context
 * @param breakdown Source VideoBreakdown data
 * @param videoId Video ID (for breakdown title lookup)
 * @param userId User ID (for ownership validation)
 * @returns Complete Quiz with all questions
 */
export async function generateQuiz(
  videoTitle: string,
  breakdown: VideoBreakdown,
  videoId: string,
  userId: string
): Promise<Quiz> {
  const startTime = Date.now();
  logger.info(`[generateQuiz] Starting generation for: ${videoTitle}`);
  logger.info(`[generateQuiz] Processing ${breakdown.topics.length} topics...`);

  try {
    // ==============================
    // PHASE 0: Title Generation/Reuse (1-3 seconds)
    // ==============================
    const titleStart = Date.now();
    const title = await generateOrReuseTitle(
      videoId,
      userId,
      videoTitle,
      breakdown.overallSummary
    );
    const titleTime = Date.now() - titleStart;
    logger.info(`[generateQuiz] Phase 0 (Title): ${titleTime}ms`);

    // ==============================
    // PHASE 1: Parallel Topic Question Generation (5-10 seconds)
    // ==============================
    const questionsStart = Date.now();
    const topicPromises = breakdown.topics.map((topic) => generateTopicQuestions(topic));

    const topics = await Promise.all(topicPromises);
    const questionsTime = Date.now() - questionsStart;
    logger.info(
      `[generateQuiz] Phase 1 (Questions): ${questionsTime}ms - Generated questions for ${topics.length} topics`
    );

    // ==============================
    // PHASE 2: Assign Sequential Question IDs (<1ms)
    // ==============================
    let questionId = 1;
    const topicsWithIds = topics.map((topic) => ({
      name: topic.name,
      questions: topic.questions.map((q) => ({
        ...q,
        id: questionId++
      }))
    }));

    const totalTime = Date.now() - startTime;
    const totalQuestions = topicsWithIds.reduce((sum, t) => sum + t.questions.length, 0);

    logger.info(`[generateQuiz] Total generation time: ${totalTime}ms (${(totalTime / 1000).toFixed(2)}s)`);
    logger.info(
      `[generateQuiz] Generated quiz: "${title}" with ${totalQuestions} questions across ${topicsWithIds.length} topics`
    );

    return {
      title,
      isSubmitted: false,
      score: 0,
      topics: topicsWithIds
    };
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[generateQuiz] Failed after ${totalTime}ms:`, error);

    // Re-throw with more context
    if (error instanceof Error) {
      throw new Error(`Failed to generate quiz: ${error.message}`);
    }
    throw new Error('Failed to generate quiz due to an unknown error');
  }
}
