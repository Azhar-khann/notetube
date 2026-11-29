import { fetchVideoDetails, fetchPlaylistDetails } from './fetchDetails';
import { generateVideoBreakdown } from './generateVideoBreakdown';
import { generateSimplifiedChapters } from './generateSimplifiedChapters';
import { generateVideoDescription } from './generateVideoDescription';
import { determineSubject } from '../../../shared/services/determineSubject';
import { triggerSubjectRecalculation } from './subjectRecalculation';
import {
  getOrCreateUncategorisedCategory,
  createVideoCollection,
  verifyCollectionOwnership,
  createVideo,
  createVideoWithoutBreakdown,
  updateCollectionActivity
} from '../db';
import { updateTaskStep, completeTask } from '../../generation-tasks/db';
import { getRemainingVideoSlots, videoLimit } from '../middleware';
import logger from '../../../lib/logger';

const MAX_DURATION_SECONDS = 4 * 60 * 60;

/**
 * Process a new playlist addition in the background.
 * Extracted from POST /add-playlist for fire-and-forget execution.
 *
 * @throws Error if any step fails (caller should handle with failTask)
 */
export async function addPlaylistProcess(
  userId: string,
  playlistId: string,
  taskId: string,
  collectionId?: string,
  categoryId?: string
): Promise<void> {
  logger.info(`[addPlaylistProcess] Starting for playlist ID: ${playlistId}`);

  // 1. Fetch playlist details
  await updateTaskStep(taskId, 'fetching_playlist');
  const playlistData = await fetchPlaylistDetails(playlistId);

  if (!playlistData.videos || playlistData.videos.length === 0) {
    throw new Error('This playlist has no videos');
  }

  // 2. Filter valid videos by duration
  const validVideos = playlistData.videos.filter(v => v.duration <= MAX_DURATION_SECONDS);
  if (validVideos.length === 0) {
    throw new Error('All videos in this playlist exceed the 4-hour limit');
  }

  // Stay within MAX_VIDEOS_PER_USER: add only as many videos as fit
  const slots = await getRemainingVideoSlots(userId);
  if (slots === 0) {
    throw new Error(`Video limit reached: this instance allows up to ${videoLimit()} videos per user.`);
  }
  const videosToAdd = validVideos.slice(0, slots);
  const skippedByLimit = validVideos.length - videosToAdd.length;
  if (skippedByLimit > 0) {
    logger.info(`[addPlaylistProcess] Adding ${videosToAdd.length} of ${validVideos.length} videos (MAX_VIDEOS_PER_USER=${videoLimit()})`);
  }

  // 3. Determine collection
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
    const subject = await determineSubject(playlistData.title, playlistData.description);
    finalCollectionId = await createVideoCollection(
      userId, targetCategoryId, playlistData.title, playlistData.description, subject
    );
  }

  // 4. Process first video with full breakdown
  await updateTaskStep(taskId, 'processing_first_video');
  let firstVideoId: string;
  let processedCount = 0;
  let pendingCount = 0;
  let skippedCount = 0;

  const firstVideo = videosToAdd[0];
  logger.info(`[addPlaylistProcess] Processing first video: ${firstVideo.videoId}`);
  const videoDetails = await fetchVideoDetails(firstVideo.videoId);
  const breakdown = await generateVideoBreakdown(
    videoDetails.transcript, videoDetails.title, videoDetails.duration
  );
  const topics = await generateSimplifiedChapters(breakdown.topics);
  const description = await generateVideoDescription(breakdown.overallSummary);

  firstVideoId = await createVideo(
    userId, finalCollectionId, firstVideo.videoId,
    videoDetails.title, description, videoDetails.duration, breakdown, topics
  );
  processedCount = 1;
  logger.info(`[addPlaylistProcess] First video processed successfully`);

  // 5. Add remaining videos without breakdown
  await updateTaskStep(taskId, 'adding_remaining_videos');
  logger.info(`[addPlaylistProcess] Adding ${videosToAdd.length - 1} remaining videos`);

  for (let i = 1; i < videosToAdd.length; i++) {
    const video = videosToAdd[i];
    try {
      await createVideoWithoutBreakdown(
        userId, finalCollectionId, video.videoId, video.title, video.duration
      );
      pendingCount++;
    } catch (error) {
      logger.error(`[addPlaylistProcess] Failed to create video ${video.videoId}:`, error);
      skippedCount++;
    }
  }

  logger.info(`[addPlaylistProcess] ${processedCount} processed, ${pendingCount} pending, ${skippedCount} skipped`);

  // 6. Finalize
  await updateTaskStep(taskId, 'saving');
  await updateCollectionActivity(finalCollectionId);

  if (collectionId) {
    triggerSubjectRecalculation(finalCollectionId);
  }

  await completeTask(taskId, {
    videoId: firstVideoId,
    collectionId: finalCollectionId,
    videosAdded: processedCount + pendingCount,
    processedImmediately: processedCount,
    pendingProcessing: pendingCount,
    skipped: skippedCount,
    skippedByLimit,
    videoLimit: videoLimit()
  });

  logger.info(`[addPlaylistProcess] Completed successfully`);
}
