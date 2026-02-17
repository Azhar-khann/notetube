import { fetchVideoDetails } from './fetchDetails';
import { generateVideoBreakdown } from './generateVideoBreakdown';
import { generateSimplifiedChapters } from './generateSimplifiedChapters';
import { generateVideoDescription } from './generateVideoDescription';
import { updateVideoWithBreakdown } from '../db';
import { updateTaskStep } from '../../generation-tasks/db';
import logger from '../../../lib/logger';

/**
 * Process a video by generating AI breakdown, simplified chapters, and description
 * This is a reusable function used by:
 * - GET /videos/:id (on-demand processing for unprocessed videos)
 *
 * @param youtubeVideoId - The YouTube video ID
 * @param videoId - The database video ID
 * @param userId - The user ID (for logging/tracking)
 * @param taskId - The generation task ID for step tracking
 * @throws Error if any processing step fails
 */
export async function processVideo(
  youtubeVideoId: string,
  videoId: string,
  userId: string,
  taskId: string
): Promise<void> {
  logger.info(`Processing video ${videoId} (YouTube: ${youtubeVideoId}) for user ${userId}`);

  // 1. Fetch video details with transcript
  await updateTaskStep(taskId, 'fetching_details');
  const videoDetails = await fetchVideoDetails(youtubeVideoId);
  logger.info(`Fetched video details for ${youtubeVideoId}`);

  // 2. Generate AI breakdown (MUST succeed)
  await updateTaskStep(taskId, 'generating_breakdown');
  const breakdown = await generateVideoBreakdown(
    videoDetails.transcript,
    videoDetails.title,
    videoDetails.duration
  );
  logger.info(`Generated breakdown for ${youtubeVideoId}`);

  // 3. Generate simplified chapters from topics (MUST succeed)
  await updateTaskStep(taskId, 'generating_chapters');
  const topics = await generateSimplifiedChapters(breakdown.topics);
  logger.info(`Generated simplified chapters for ${youtubeVideoId}`);

  // 4. Generate video description from summary (MUST succeed)
  await updateTaskStep(taskId, 'generating_description');
  const description = await generateVideoDescription(breakdown.overallSummary);
  logger.info(`Generated description for ${youtubeVideoId}`);

  // 5. Update video record with complete data
  await updateTaskStep(taskId, 'saving');
  await updateVideoWithBreakdown(videoId, description, breakdown, topics);
  logger.info(`Updated video ${videoId} with processing data`);
}
