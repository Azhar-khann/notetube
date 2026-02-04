import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';

import { createVideoSchema, createPlaylistSchema, updateVideoProgressSchema } from './types';
import type { AddVideoResponse, AddPlaylistResponse } from './types';
import {
  getOrCreateUncategorisedCategory,
  createVideoCollection,
  verifyCollectionOwnership,
  createVideo,
  createVideoWithoutBreakdown,
  updateCollectionActivity,
  getVideoById,
  getVideoWithMetadata,
  updateVideoProgress
} from './db';
import { processVideo } from './services/processVideo';
import { checkVideoLimit } from '../videos/middleware';
import { extractYoutubeId, extractPlaylistId } from './services/extractIds';
import { fetchVideoDetails, fetchPlaylistDetails } from './services/fetchDetails';
import { generateVideoBreakdown } from './services/generateVideoBreakdown';
import { generateVideoDescription } from './services/generateVideoDescription';
import { generateCollectionInfo } from './services/generateCollectionInfo';
import { generateSimplifiedChapters } from './services/generateSimplifiedChapters';
import { determineSubject } from '../../shared/services/determineSubject';
import { triggerSubjectRecalculation } from './services/subjectRecalculation';


const router = Router();

router.use(requireAuth as any);

/**
 * GET /videos/:id
 * Get a single video with its details
 * If video is not processed, process it synchronously before returning
 */
router.get('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Fetch video with metadata to check processing status
  const videoMetadata = await getVideoWithMetadata(id, req.user!.id);

  if (!videoMetadata) {
    return res.status(404).json({
      error: 'Video not found',
      message: 'The requested video does not exist or you do not have access to it'
    });
  }

  // Check if video is processed (has breakdown and topics)
  const isProcessed = videoMetadata.breakdown !== null && videoMetadata.topics !== null;

  if (!isProcessed) {
    // Video not processed - process it now (synchronously)
    logger.info(`Video ${id} not processed, processing now...`);

    try {
      await processVideo(
        videoMetadata.youtubeId,
        videoMetadata.id,
        req.user!.id,
        videoMetadata.collectionId
      );
      logger.info(`Successfully processed video ${id}`);
    } catch (error) {
      logger.error(`Failed to process video ${id}:`, error);
      return res.status(500).json({
        error: 'Processing error',
        message: 'An error occurred while processing the video. Please try again later.'
      });
    }
  }

  // Get and return the processed video
  const video = await getVideoById(id, req.user!.id);

  if (!video) {
    return res.status(404).json({
      error: 'Video not found',
      message: 'The requested video does not exist or you do not have access to it'
    });
  }

  return res.json(video);
}));


/**
 * PATCH /videos/:id/progress
 * Update video watch progress and completion status
 * Blocks progress updates on unprocessed videos
 */
router.put('/:id/progress', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Validate request body
  const validated = updateVideoProgressSchema.parse(req.body);
  const { progress } = validated;

  // Check if video exists and is processed
  const videoMetadata = await getVideoWithMetadata(id, req.user!.id);

  if (!videoMetadata) {
    return res.status(404).json({
      error: 'Video not found',
      message: 'The requested video does not exist or you do not have access to it'
    });
  }

  // Check if video is processed (has breakdown and topics)
  const isProcessed = videoMetadata.breakdown !== null && videoMetadata.topics !== null;

  if (!isProcessed) {
    return res.status(422).json({
      error: 'Video not processed',
      message: 'Cannot track progress on unprocessed video. Please view the video first to trigger processing.'
    });
  }

  // Update video progress (completion calculated server-side based on 95% threshold)
  const updated = await updateVideoProgress(id, req.user!.id, progress, videoMetadata.duration);

  if (!updated) {
    return res.status(404).json({
      error: 'Video not found',
      message: 'The requested video does not exist or you do not have access to it'
    });
  }

  return res.status(200).json({
    message: 'Progress updated successfully'
  });
}));


/**
 * POST /videos
 * Add a new video with automatic AI breakdown
 * Workflow:
 * 1. Extract and validate YouTube ID
 * 2. Fetch video details from Scrape Creators API
 * 3. Generate AI breakdown (chapters and summary)
 * 4. Generate keypoints from chapters
 * 5. Generate video description
 * 6. Determine or create collection
 * 7. Create video record with complete data
 * 8. Update collection activity
 *
 * All processing is SYNCHRONOUS - video is only created after all LLM processing succeeds
 */
router.post('/add-video',checkVideoLimit, tryCatchWrapper( async (req: AuthRequest, res) => {
    logger.info('Adding video for userId:', req.user!.id);

    // 1. Validate request body
    const validated = createVideoSchema.parse(req.body);
    const { youtubeVideoLink, collectionId, categoryId } = validated;

    // 2. Extract YouTube ID
    const youtubeVideoId = extractYoutubeId(youtubeVideoLink);
    if (!youtubeVideoId) {
      return res.status(400).json({
        error: 'Invalid YouTube URL',
        message:
          'Please provide a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/embed/...)'
      });
    }

    logger.info('Extracted YouTube video ID:', youtubeVideoId);

    // 3. Fetch video details from Scrape Creators API
    let videoDetails;
    try {
      videoDetails = await fetchVideoDetails(youtubeVideoId);
    } catch (error) {
      logger.error('Failed to fetch video details:', error);
      return res.status(424).json({
        error: 'Failed to fetch video details',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to fetch video information from YouTube'
      });
    }

    logger.info('Fetched video details')

    // 4. Validate 4-hour maximum duration
    const MAX_DURATION_SECONDS = 4 * 60 * 60; // 4 hours = 14,400 seconds
    if (videoDetails.duration > MAX_DURATION_SECONDS) {
      return res.status(400).json({
        error: 'Video too long',
        message: 'Videos longer than 4 hours are not supported. Please choose a shorter video.',
        duration: videoDetails.duration,
        maxDuration: MAX_DURATION_SECONDS
      });
    }

    // 5. Generate AI breakdown (MUST succeed - blocking)
    logger.info('generating video breakdown for videoId:', youtubeVideoId);
    let breakdown;
    try {
      breakdown = await generateVideoBreakdown(
        videoDetails.transcript,
        videoDetails.title,
        videoDetails.duration
      );
    } catch (error) {
      logger.error('Failed to generate video breakdown:', error);
      return res.status(500).json({
        error: 'Processing error',
        message: 'An error occurred while processing the video. Please try again later.'
      });
    }

    logger.info('Generated breakdown completed');
    // 6. Generate simplified chapters from topics (MUST succeed - blocking)
    let topics;
    try {
      topics = await generateSimplifiedChapters(breakdown.topics);
    } catch (error) {
      logger.error('Failed to generate simplified chapters:', error);
      return res.status(500).json({
        error: 'Processing error',
        message: 'An error occurred while processing the video. Please try again later.'
      });
    }

    logger.info('Generated simplified chapters completed');

    // 7. Generate video description from summary (MUST succeed - blocking)
    let description;
    try {
      description = await generateVideoDescription(breakdown.overallSummary);
    } catch (error) {
      logger.error('Failed to generate video description:', error);
      return res.status(500).json({
        error: 'Processing error',
        message: 'An error occurred while processing the video. Please try again later.'
      });
    }

    logger.info('Generated video description completed');

    // 6. Determine collection
    let finalCollectionId: string;

    if (collectionId) {
      // Scenario 1: User provided collection ID - verify ownership
      const ownsCollection = await verifyCollectionOwnership(req.user!.id, collectionId);
      if (!ownsCollection) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You do not have access to this collection'
        });
      }
      finalCollectionId = collectionId;
    } else {
      // Need to create a new collection
      let targetCategoryId: string;

      if (categoryId) {
        // Scenario 2: User provided category ID - use it
        targetCategoryId = categoryId;
      } else {
        // Scenario 3: No collection or category - use Uncategorised
        targetCategoryId = await getOrCreateUncategorisedCategory(req.user!.id);
      }

      // Generate collection info using LLM
      const collectionInfo = await generateCollectionInfo(
        videoDetails.title,
        videoDetails.description
      );

      // Determine subject using LLM
      const subject = await determineSubject(
        collectionInfo.title,
        collectionInfo.description
      );

      // Create new collection
      finalCollectionId = await createVideoCollection(
        req.user!.id,
        targetCategoryId,
        collectionInfo.title,
        collectionInfo.description,
        subject
      );
    }

    // 7. Create video in database with ALL complete data
    const videoId = await createVideo(
      req.user!.id,
      finalCollectionId,
      youtubeVideoId,
      videoDetails.title,
      description,
      videoDetails.duration,
      breakdown,
      topics
    );

    // 8. Update collection last_activity
    await updateCollectionActivity(finalCollectionId);

    // 9. Trigger async subject recalculation for EXISTING collections only
    if (collectionId) {
      triggerSubjectRecalculation(finalCollectionId);
    }

    // 10. Return success response
    const response: AddVideoResponse = {
      videoId,
      collectionId: finalCollectionId
    };

    return res.status(201).json(response);
  })
);



router.post('/add-playlist', checkVideoLimit, tryCatchWrapper(async (req: AuthRequest, res) => {
  logger.info('Adding playlist for userId:', req.user!.id);

  // 1. Validate request body
  const validated = createPlaylistSchema.parse(req.body);
  const { youtubePlaylistLink, collectionId, categoryId } = validated;

  // 2. Extract playlist ID
  const playlistId = extractPlaylistId(youtubePlaylistLink);
  if (!playlistId) {
    return res.status(400).json({
      error: 'Invalid YouTube playlist URL',
      message: 'Please provide a valid YouTube playlist URL'
    });
  }

  logger.info('Extracted YouTube playlist ID:', playlistId);

  // 3. Fetch playlist details
  let playlistData;
  try {
    playlistData = await fetchPlaylistDetails(playlistId);
  } catch (error) {
    logger.error('Failed to fetch playlist details:', error);
    return res.status(424).json({
      error: 'Failed to fetch playlist details',
      message: error instanceof Error ? error.message : 'Unable to fetch playlist information'
    });
  }

  if (!playlistData.videos || playlistData.videos.length === 0) {
    return res.status(400).json({
      error: 'Empty playlist',
      message: 'This playlist has no videos'
    });
  }

  // 4. Validate 4-hour maximum duration for all videos
  const MAX_DURATION_SECONDS = 4 * 60 * 60;
  const validVideos = playlistData.videos.filter(v => v.duration <= MAX_DURATION_SECONDS);
  
  if (validVideos.length === 0) {
    return res.status(400).json({
      error: 'No valid videos',
      message: 'All videos in this playlist exceed the 4-hour limit'
    });
  }

  // 5. Determine collection
  let finalCollectionId: string;

  if (collectionId) {
    // User provided collection ID - verify ownership
    const ownsCollection = await verifyCollectionOwnership(req.user!.id, collectionId);
    if (!ownsCollection) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this collection'
      });
    }
    finalCollectionId = collectionId;
  } else {
    // Create new collection based on playlist metadata
    let targetCategoryId: string;

    if (categoryId) {
      targetCategoryId = categoryId;
    } else {
      targetCategoryId = await getOrCreateUncategorisedCategory(req.user!.id);
    }

    // Determine subject using playlist title and description
    const subject = await determineSubject(playlistData.title, playlistData.description);

    // Create new collection
    finalCollectionId = await createVideoCollection(
      req.user!.id,
      targetCategoryId,
      playlistData.title,
      playlistData.description,
      subject
    );
  }

  // 6. Process videos
  let firstVideoId: string | null = null;
  let processedCount = 0;
  let pendingCount = 0;
  let skippedCount = 0;

  // Process ONLY first video with full breakdown
  const firstVideo = validVideos[0];
  
  try {
    logger.info('Processing first video with full breakdown:', firstVideo.videoId);
    
    // Fetch full video details with transcript
    const videoDetails = await fetchVideoDetails(firstVideo.videoId);

    // Generate AI breakdown
    const breakdown = await generateVideoBreakdown(
      videoDetails.transcript,
      videoDetails.title,
      videoDetails.duration
    );

    // Generate simplified chapters from topics
    const topics = await generateSimplifiedChapters(breakdown.topics);

    // Generate description
    const description = await generateVideoDescription(breakdown.overallSummary);

    // Create video with complete data
    firstVideoId = await createVideo(
      req.user!.id,
      finalCollectionId,
      firstVideo.videoId,
      videoDetails.title,
      description,
      videoDetails.duration,
      breakdown,
      topics
    );

    processedCount = 1;
    logger.info('First video processed successfully');
  } catch (error) {
    logger.error(`Failed to process first video ${firstVideo.videoId}:`, error);
    return res.status(500).json({
      error: 'Processing error',
      message: 'An error occurred while processing the video. Please try again later.'
    });
  }

  // Process remaining videos - preserve order
  logger.info(`Processing remaining ${validVideos.length - 1} videos without breakdown`);
  
  for (let i = 1; i < validVideos.length; i++) {
    const video = validVideos[i];
    
    try {
      await createVideoWithoutBreakdown(
        req.user!.id,
        finalCollectionId,
        video.videoId,
        video.title,      // From playlist API
        video.duration    // From playlist API
      );
      pendingCount++;
    } catch (error) {
      logger.error(`Failed to create video ${video.videoId}:`, error);
      skippedCount++;
    }
  }

  logger.info(`Playlist processing complete: ${processedCount} processed, ${pendingCount} pending, ${skippedCount} skipped`);

  // Update collection activity
  await updateCollectionActivity(finalCollectionId);

  // Trigger async subject recalculation for EXISTING collections only
  if (collectionId) {
    triggerSubjectRecalculation(finalCollectionId);
  }

  // 7. Return response
  const response: AddPlaylistResponse = {
    videoId: firstVideoId,
    collectionId: finalCollectionId,
    videosAdded: processedCount + pendingCount,
    processedImmediately: processedCount,
    pendingProcessing: pendingCount,
    skipped: skippedCount
  };

  return res.status(201).json(response);
}));


export default router;