import type { VideoBreakdown, Breakdown } from '../types';
import { enhanceMainTopic } from './enhanceMainTopic';
import { generateKeyTakeaways } from './generateKeyTakeaways';
import { generateMindMap } from './generateMindMap';
import { enhanceTitleAndOverview } from './enhanceTitleAndOverview';
import logger from '../../../lib/logger';

/**
 * Generate complete breakdown with LLM enhancements (WITHOUT subtopic details)
 *
 * Parallelization strategy:
 * 1. Phase 1: Enhance all main topics in parallel (most expensive operation)
 * 2. Phase 2: Generate key takeaways and mind map in parallel
 * 3. Phase 3: Combine all results into final Breakdown
 *
 * @param videoTitle Video title for context
 * @param videoDuration Total video duration in seconds
 * @param breakdown Source VideoBreakdown data
 * @returns Complete Breakdown with all enhancements (subtopics without details)
 */
export async function generateBreakdown(
  videoTitle: string,
  videoDuration: number,
  breakdown: VideoBreakdown
): Promise<Breakdown> {
  const startTime = Date.now();
  logger.info(`[generateBreakdown] Starting generation for: ${videoTitle}`);
  logger.info(`[generateBreakdown] Original overview length: ${breakdown.overallSummary.length} chars (target ~500)`);

  try {
    // ==============================
    // PHASE 0: Enhance Title & Overview (1-2 seconds)
    // ==============================
    const metadataEnhancementStart = Date.now();
    const enhanced = await enhanceTitleAndOverview(videoTitle, breakdown.overallSummary);
    const enhancedTitle = enhanced.title;
    const enhancedOverview = enhanced.overview;
    const metadataEnhancementTime = Date.now() - metadataEnhancementStart;
    logger.info(`[generateBreakdown] Phase 0 (Title & Overview): ${metadataEnhancementTime}ms`);

    logger.info(`[generateBreakdown] Processing ${breakdown.topics.length} topics...`);

    // PHASE 1: Enhance all main topics in parallel (most expensive ~50-60% of time)
    const topicEnhancementStart = Date.now();
    const enhancedTopicsPromises = breakdown.topics.map((topic) => enhanceMainTopic(topic));

    const enhancedTopics = await Promise.all(enhancedTopicsPromises);
    const topicEnhancementTime = Date.now() - topicEnhancementStart;
    logger.info(
      `[generateBreakdown] Enhanced ${enhancedTopics.length} topics in ${topicEnhancementTime}ms`
    );

    // PHASE 2: Generate key takeaways and mind map in parallel (~30-40% of time)
    const metadataStart = Date.now();
    const [keyTakeaways, conceptMap] = await Promise.all([
      generateKeyTakeaways(breakdown, videoTitle),
      generateMindMap(breakdown, videoTitle)
    ]);
    const metadataTime = Date.now() - metadataStart;
    logger.info(`[generateBreakdown] Generated metadata in ${metadataTime}ms`);

    // PHASE 3: Combine all results (<1% of time)
    const breakdownResult: Breakdown = {
      title: enhancedTitle,
      videoDuration,
      overview: enhancedOverview,
      mainTopics: enhancedTopics,
      keyTakeaways,
      conceptMap
    };

    const totalTime = Date.now() - startTime;
    logger.info(`[generateBreakdown] Total generation time: ${totalTime}ms (${(totalTime / 1000).toFixed(2)}s)`);
    logger.info(`[generateBreakdown] Enhanced breakdown: "${enhancedTitle}" (overview: ${enhancedOverview.length} chars)`);
    logger.info(
      `[generateBreakdown] Generated breakdown with ${enhancedTopics.length} topics, ` +
        `${keyTakeaways.length} key takeaways, and mind map`
    );

    return breakdownResult;
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[generateBreakdown] Failed after ${totalTime}ms:`, error);
    
    // Re-throw with more context
    if (error instanceof Error) {
      throw new Error(`Failed to generate breakdown: ${error.message}`);
    }
    throw new Error('Failed to generate breakdown due to an unknown error');
  }
}
 