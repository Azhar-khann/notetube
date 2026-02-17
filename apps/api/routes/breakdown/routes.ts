import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import {
  getVideoBreakdownData,
  getBreakdown,
  saveBreakdown,
  getChapterForSubtopic,
  getSubtopicDetails,
  saveSubtopicDetails
} from './db';
import { generateBreakdown } from './services/generateBreakdown';
import { generateSubtopicDetails } from './services/generateSubtopicDetails';
import { createTask, completeTask, failTask, getActiveTasks } from '../generation-tasks/db';

const router = Router();

// Apply authentication to all routes
router.use(requireAuth as any);

/**
 * GET /videos/:videoId/breakdown
 * Fetch cached breakdown for a video
 * Returns 404 if not generated yet
 */
router.get(
  '/videos/:videoId/breakdown',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;

    // Check for cached breakdown
    const cached = await getBreakdown(videoId, req.user!.id);

    if (!cached) {
      return res.status(404).json({
        error: 'Breakdown not found',
        message:
          'Breakdown has not been generated for this video. Use POST /videos/:videoId/breakdown/generate to create it.'
      });
    }

    return res.json(cached);
  })
);

/**
 * POST /videos/:videoId/breakdown/generate
 * Generate and cache breakdown for a video (without subtopic details)
 *
 * This is a synchronous operation that may take 8-18 seconds
 * depending on the number of topics.
 *
 * Process:
 * 1. Verify video exists and has source breakdown
 * 2. Generate enhanced breakdown with parallel LLM calls
 * 3. Cache result in database
 * 4. Return generated breakdown
 */
router.post(
  '/videos/:videoId/breakdown/generate',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;

    logger.info(`[POST /breakdown/generate] Starting generation for video: ${videoId}`);

    // Prevent duplicate generation
    const existingTasks = await getActiveTasks(req.user!.id, 'breakdown', videoId);
    if (existingTasks.some(t => t.status === 'processing')) {
      return res.status(409).json({ error: 'Generation already in progress' });
    }

    const taskId = await createTask(req.user!.id, 'breakdown', videoId);

    // Get source breakdown data
    const videoData = await getVideoBreakdownData(videoId, req.user!.id);

    if (!videoData) {
      await failTask(taskId, 'Video not found');
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!videoData.breakdown) {
      await failTask(taskId, 'Source breakdown not available');
      return res.status(400).json({
        error: 'Source breakdown not available',
        message:
          'This video does not have a source breakdown. Process the video first to generate breakdown data.'
      });
    }

    try {
      // Generate breakdown with LLM enhancements
      const startTime = Date.now();
      const breakdown = await generateBreakdown(
        videoData.title,
        videoData.duration,
        videoData.breakdown
      );
      const generationTime = Date.now() - startTime;

      // Cache the result
      await saveBreakdown(videoId, req.user!.id, breakdown);
      await completeTask(taskId);

      logger.info(
        `[POST /breakdown/generate] Breakdown generated and cached in ${generationTime}ms`
      );

      return res.status(201).json({
        breakdown
      });
    } catch (error) {
      await failTask(taskId, error instanceof Error ? error.message : 'Generation failed');
      throw error;
    }
  })
);

/**
 * GET /videos/:videoId/breakdown/subtopics/:subtopicId/details
 * Generate detailed explanation for a specific subtopic on-demand
 *
 * This endpoint checks cache first, then generates if needed.
 * First request: ~3-5 seconds (generates and caches)
 * Subsequent requests: Instant (returns cached)
 */
router.get(
  '/videos/:videoId/breakdown/subtopics/:subtopicId/details',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId, subtopicId } = req.params;

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(subtopicId)) {
      return res.status(400).json({
        error: 'Invalid subtopic ID',
        message: 'Subtopic ID must be a valid UUID'
      });
    }

    // Check if details already exist in cache
    const cachedDetails = await getSubtopicDetails(videoId, subtopicId, req.user!.id);

    if (cachedDetails) {
      return res.json({
        details: cachedDetails
      });
    }


    // Fetch chapter data from source breakdown using UUID
    const chapter = await getChapterForSubtopic(videoId, subtopicId, req.user!.id);

    if (!chapter) {
      return res.status(404).json({
        error: 'Subtopic not found',
        message: 'Invalid subtopic ID or video does not have source breakdown'
      });
    }

    // Generate details
    const startTime = Date.now();
    const details = await generateSubtopicDetails(chapter);
    const generationTime = Date.now() - startTime;

    // Save to cache
    await saveSubtopicDetails(videoId, subtopicId, details, req.user!.id);


    return res.json({
      details
    });
  })
);

export default router;
