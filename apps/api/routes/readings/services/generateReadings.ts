import type { VideoBreakdown, ReadingTopic } from '../types';
import { generateTopicReadings } from './generateTopicReadings';
import { buildTopicContext } from './buildTopicContext';
import logger from '../../../lib/logger';

/**
 * Generate readings for all topics in a video breakdown
 *
 * Strategy:
 * 1. Build context for each topic from chapters
 * 2. Search for readings for each topic in parallel (3-5 per topic)
 * 3. Assign sequential reading IDs across all topics
 * 4. Return complete ReadingTopic array
 *
 * @param videoTitle - Video title for context
 * @param breakdown - Source VideoBreakdown data
 * @returns Array of ReadingTopic with readings
 */
export async function generateReadings(
  videoTitle: string,
  breakdown: VideoBreakdown
): Promise<ReadingTopic[]> {
  const startTime = Date.now();
  logger.info(`[generateReadings] Starting for: "${videoTitle}"`);
  logger.info(`[generateReadings] Processing ${breakdown.topics.length} topics...`);

  try {
    // Phase 1: Build context for each topic
    const topicContexts = breakdown.topics.map(topic => buildTopicContext(topic));

    // Phase 2: Search for readings in parallel (3-5 per topic)
    const readingsPromises = topicContexts.map(ctx =>
      generateTopicReadings(ctx, videoTitle, breakdown.overallSummary)
    );

    const topicReadings = await Promise.all(readingsPromises);

    // Phase 3: Assign sequential reading IDs across all topics
    let readingId = 1;
    const topicsWithIds: ReadingTopic[] = topicReadings.map((topicResult, idx) => ({
      topic: breakdown.topics[idx].topic,
      description: topicResult.description,
      readings: topicResult.readings.map(reading => ({
        ...reading,
        id: readingId++,
        completed: false
      }))
    }));

    const totalTime = Date.now() - startTime;
    const totalReadings = topicsWithIds.reduce((sum, t) => sum + t.readings.length, 0);

    logger.info(
      `[generateReadings] Complete: ${totalReadings} readings across ${topicsWithIds.length} topics in ${totalTime}ms (${(totalTime / 1000).toFixed(2)}s)`
    );

    return topicsWithIds;
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[generateReadings] Failed after ${totalTime}ms:`, error);

    // Re-throw with context
    if (error instanceof Error) {
      throw new Error(`Failed to generate readings: ${error.message}`);
    }
    throw new Error('Failed to generate readings due to an unknown error');
  }
}
