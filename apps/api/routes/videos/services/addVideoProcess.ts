import { fetchVideoDetails } from './fetchDetails';
import { generateVideoBreakdown } from './generateVideoBreakdown';
import { generateSimplifiedChapters } from './generateSimplifiedChapters';
import { generateVideoDescription } from './generateVideoDescription';
import { generateCollectionInfo } from './generateCollectionInfo';
import { determineSubject } from '../../../shared/services/determineSubject';
import { triggerSubjectRecalculation } from './subjectRecalculation';
import {
  getOrCreateUncategorisedCategory,
  createVideoCollection,
  verifyCollectionOwnership,
  createVideo,
  updateCollectionActivity
} from '../db';
import { updateTaskStep, completeTask } from '../../generation-tasks/db';
import logger from '../../../lib/logger';

/**
 * Process a new video addition in the background.
 * Extracted from POST /add-video for fire-and-forget execution.
 *
 * @throws Error if any step fails (caller should handle with failTask)
 */
export async function addVideoProcess(
  userId: string,
  youtubeVideoId: string,
  taskId: string,
  collectionId?: string,
  categoryId?: string
): Promise<void> {
  logger.info(`[addVideoProcess] Starting for YouTube ID: ${youtubeVideoId}`);

  // 1. Fetch video details
  await updateTaskStep(taskId, 'fetching_details');
  const videoDetails = await fetchVideoDetails(youtubeVideoId);
  logger.info(`[addVideoProcess] Fetched video details`);

  // 2. Generate AI breakdown (videos longer than 2 hours are processed in 2-hour chunks)
  await updateTaskStep(taskId, 'generating_breakdown');
  const breakdown = await generateVideoBreakdown(
    videoDetails.transcript, videoDetails.title, videoDetails.duration
  );
  logger.info(`[addVideoProcess] Generated breakdown`);

  // 3. Generate simplified chapters
  await updateTaskStep(taskId, 'generating_chapters');
  const topics = await generateSimplifiedChapters(breakdown.topics);
  logger.info(`[addVideoProcess] Generated chapters`);

  // 4. Generate video description
  await updateTaskStep(taskId, 'generating_description');
  const description = await generateVideoDescription(breakdown.overallSummary);
  logger.info(`[addVideoProcess] Generated description`);

  // 5. Determine collection
  await updateTaskStep(taskId, 'creating_collection');
  let finalCollectionId: string;

  if (collectionId) {
    const ownsCollection = await verifyCollectionOwnership(userId, collectionId);
    if (!ownsCollection) {
      throw new Error('You do not have access to this collection');
    }
    finalCollectionId = collectionId;
  } else {
    const targetCategoryId = categoryId || await getOrCreateUncategorisedCategory(userId);
    const collectionInfo = await generateCollectionInfo(videoDetails.title, videoDetails.description);
    const subject = await determineSubject(collectionInfo.title, collectionInfo.description);
    finalCollectionId = await createVideoCollection(
      userId, targetCategoryId, collectionInfo.title, collectionInfo.description, subject
    );
  }

  // 6. Save to database
  await updateTaskStep(taskId, 'saving');
  const videoId = await createVideo(
    userId, finalCollectionId, youtubeVideoId,
    videoDetails.title, description, videoDetails.duration, breakdown, topics
  );

  await updateCollectionActivity(finalCollectionId);

  if (collectionId) {
    triggerSubjectRecalculation(finalCollectionId);
  }

  // 7. Complete task with result
  await completeTask(taskId, { videoId, collectionId: finalCollectionId });
  logger.info(`[addVideoProcess] Completed successfully. videoId: ${videoId}`);
}
