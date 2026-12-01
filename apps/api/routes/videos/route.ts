import { Router } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import { isDemoMode } from '../../lib/demoMode';

import { createVideoSchema, createPlaylistSchema, updateVideoProgressSchema } from './types';
import {
  getVideoById,
  getVideoWithMetadata,
  updateVideoProgress,
  updateVideoStatus
} from './db';
import { processVideo } from './services/processVideo';
import { addVideoProcess } from './services/addVideoProcess';
import { addPlaylistProcess } from './services/addPlaylistProcess';
import { enforceVideoCap } from './middleware';
import { extractYoutubeId, extractPlaylistId } from './services/extractIds';
import { PLAYLIST_NEEDS_KEY_MESSAGE } from './services/fetchDetails';
import { createTask, completeTask, failTask, getActiveTasks } from '../generation-tasks/db';


const router = Router();

/**
 * GET /videos/:id
 * Get a single video with its details
 * If video is unprocessed, triggers async processing and returns immediately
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

  // If unprocessed, trigger async processing and return immediately (never in the read-only demo)
  if (videoMetadata.status === 'unprocessed' && !isDemoMode()) {
    logger.info(`Video ${id} is unprocessed, triggering async processing...`);

    // Update status to 'processing'
    await updateVideoStatus(id, 'processing');

    // Create a generation task for tracking
    const taskId = await createTask(req.user!.id, 'process_video', id);

    // Fire-and-forget: process in background
    processVideo(
      videoMetadata.youtubeId,
      videoMetadata.id,
      req.user!.id,
      taskId
    )
      .then(() => {
        completeTask(taskId);
        logger.info(`Successfully processed video ${id} (async)`);
      })
      .catch(async (error) => {
        logger.error(`Failed to process video ${id} (async):`, error);
        await failTask(taskId, error instanceof Error ? error.message : 'Processing failed');
        await updateVideoStatus(id, 'unprocessed');
      });

    // Return video immediately with processing status
    const video = await getVideoById(id, req.user!.id);
    return res.json(video);
  }

  // For 'processing' or 'processed' videos, return current state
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
 * PUT /videos/:id/progress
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

  // Check if video is processed
  if (videoMetadata.status !== 'processed') {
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
 * POST /videos/add-video
 * Add a new video with automatic AI breakdown
 *
 * Validates input synchronously, then fires off background processing.
 * Returns 202 with taskId immediately. Frontend polls generation-tasks for progress.
 */
router.post('/add-video', enforceVideoCap, tryCatchWrapper(async (req: AuthRequest, res) => {
  const validated = createVideoSchema.parse(req.body);
  const { youtubeVideoLink, collectionId, categoryId } = validated;

  // Extract YouTube ID
  const youtubeVideoId = extractYoutubeId(youtubeVideoLink);
  if (!youtubeVideoId) {
    return res.status(400).json({
      error: 'Invalid YouTube URL',
      message: 'Please provide a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/embed/...)'
    });
  }

  // Prevent duplicate active task
  const existingTasks = await getActiveTasks(req.user!.id, 'add_video');
  if (existingTasks.some(t => t.status === 'processing')) {
    return res.status(409).json({ error: 'A video is already being added' });
  }

  // Create task and fire-and-forget
  const taskId = await createTask(req.user!.id, 'add_video');
  logger.info(`[POST /add-video] Task ${taskId} created for YouTube ID: ${youtubeVideoId}`);

  addVideoProcess(req.user!.id, youtubeVideoId, taskId, collectionId, categoryId)
    .catch(async (error) => {
      logger.error('[POST /add-video] Background processing failed:', error);
      await failTask(taskId, error instanceof Error ? error.message : 'An unexpected error occurred');
    });

  return res.status(202).json({ taskId });
}));


/**
 * POST /videos/add-playlist
 * Add a playlist with automatic AI processing of first video
 *
 * Validates input synchronously, then fires off background processing.
 * Returns 202 with taskId immediately. Frontend polls generation-tasks for progress.
 */
router.post('/add-playlist', enforceVideoCap, tryCatchWrapper(async (req: AuthRequest, res) => {
  // Fail fast: the free captions path can't list a playlist's videos
  if (!process.env.SCRAPE_CREATORS_API_KEY) {
    return res.status(400).json({
      error: 'Scrape Creators key required',
      message: PLAYLIST_NEEDS_KEY_MESSAGE
    });
  }

  const validated = createPlaylistSchema.parse(req.body);
  const { youtubePlaylistLink, collectionId, categoryId } = validated;

  // Extract playlist ID
  const playlistId = extractPlaylistId(youtubePlaylistLink);
  if (!playlistId) {
    return res.status(400).json({
      error: 'Invalid YouTube playlist URL',
      message: 'Please provide a valid YouTube playlist URL'
    });
  }

  // Prevent duplicate active task
  const existingTasks = await getActiveTasks(req.user!.id, 'add_playlist');
  if (existingTasks.some(t => t.status === 'processing')) {
    return res.status(409).json({ error: 'A playlist is already being added' });
  }

  // Create task and fire-and-forget
  const taskId = await createTask(req.user!.id, 'add_playlist');
  logger.info(`[POST /add-playlist] Task ${taskId} created for playlist ID: ${playlistId}`);

  addPlaylistProcess(req.user!.id, playlistId, taskId, collectionId, categoryId)
    .catch(async (error) => {
      logger.error('[POST /add-playlist] Background processing failed:', error);
      await failTask(taskId, error instanceof Error ? error.message : 'An unexpected error occurred');
    });

  return res.status(202).json({ taskId });
}));


export default router;
