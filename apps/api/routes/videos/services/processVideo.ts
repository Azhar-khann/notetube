import { fetchVideoDetails } from './fetchDetails';
import { generateVideoBreakdown } from './generateVideoBreakdown';
import { generateSimplifiedChapters } from './generateSimplifiedChapters';
import { generateVideoDescription } from './generateVideoDescription';
import { updateVideoWithBreakdown } from '../db';
import logger from '../../../lib/logger';

/**
 * Optional callback for progress updates during processing
 */
type ProgressCallback = (progress: number) => void;

/**
 * Process a video by generating AI breakdown, simplified chapters, and description
 * This is a reusable function used by:
 * - GET /videos/:id (on-demand processing for unprocessed videos)
 *
 * @param youtubeVideoId - The YouTube video ID
 * @param videoId - The database video ID
 * @param userId - The user ID (for logging/tracking)
 * @param collectionId - The collection ID (for logging/tracking)
 * @param onProgress - Optional callback for progress updates (0-100)
 * @throws Error if any processing step fails
 */
export async function processVideo(
  youtubeVideoId: string,
  videoId: string,
  userId: string,
  collectionId: string,
  onProgress?: ProgressCallback
): Promise<void> {
  logger.info(`Processing video ${videoId} (YouTube: ${youtubeVideoId}) for user ${userId}`);

  onProgress?.(10);

  // 1. Fetch video details with transcript
  const videoDetails = await fetchVideoDetails(youtubeVideoId);
  logger.info(`Fetched video details for ${youtubeVideoId}`);

  onProgress?.(30);

  // 2. Generate AI breakdown (MUST succeed)
  const breakdown = await generateVideoBreakdown(
    videoDetails.transcript,
    videoDetails.title,
    videoDetails.duration
  );
  logger.info(`Generated breakdown for ${youtubeVideoId}`);

  onProgress?.(60);

  // 3. Generate simplified chapters from topics (MUST succeed)
  const topics = await generateSimplifiedChapters(breakdown.topics);
  logger.info(`Generated simplified chapters for ${youtubeVideoId}`);

  onProgress?.(80);

  // 4. Generate video description from summary (MUST succeed)
  const description = await generateVideoDescription(breakdown.overallSummary);
  logger.info(`Generated description for ${youtubeVideoId}`);

  onProgress?.(90);

  // 5. Update video record with complete data
  await updateVideoWithBreakdown(videoId, description, breakdown, topics);
  logger.info(`Updated video ${videoId} with processing data`);

  onProgress?.(100);
}
