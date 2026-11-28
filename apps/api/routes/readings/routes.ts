import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import {
  getVideoBreakdownData,
  getReadings,
  saveReadings,
  updateReadingStatus,
  findReadingById
} from './db';
import { generateReadings } from './services/generateReadings';
import { updateReadingStatusSchema, ReadingsResponse } from './types';
import { createTask, completeTask, failTask, getActiveTasks } from '../generation-tasks/db';

const router = Router();

// Apply authentication to all routes
router.use(requireAuth as any);

/**
 * GET /videos/:videoId/readings
 * Fetch cached readings for a video
 *
 * Returns 404 if readings haven't been generated yet
 */
router.get(
    '/videos/:videoId/readings',
    tryCatchWrapper(async (req: AuthRequest, res) => {
    
        const { videoId } = req.params;

        const cached = await getReadings(videoId, req.user!.id);

        const response: ReadingsResponse = { readings: cached || [] };
        return res.json(response);
    })
);
 
/**
 * POST /videos/:videoId/readings/generate
 * Generate AI-recommended readings from video breakdown
 *
 * Process:
 * 1. Verify video exists and has breakdown
 * 2. Search for readings per topic in parallel (using OpenAI hosted web search)
 * 3. Cache result in database (UPSERT)
 * 4. Return generated readings
 */
router.post(
  '/videos/:videoId/readings/generate',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId } = req.params;

    logger.info(`[POST /readings/generate] Starting for video: ${videoId}`);

    // Prevent duplicate generation
    const existingTasks = await getActiveTasks(req.user!.id, 'readings', videoId);
    if (existingTasks.some(t => t.status === 'processing')) {
      return res.status(409).json({ error: 'Generation already in progress' });
    }

    const taskId = await createTask(req.user!.id, 'readings', videoId);

    // Get source breakdown data
    const videoData = await getVideoBreakdownData(videoId, req.user!.id);

    if (!videoData) {
      await failTask(taskId, 'Video not found');
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!videoData.breakdown) {
      await failTask(taskId, 'Breakdown not available');
      return res.status(400).json({
        error: 'Breakdown not available',
        message:
          'This video does not have a breakdown. Generate the breakdown first before finding readings.'
      });
    }

    if (!videoData.breakdown.topics || videoData.breakdown.topics.length === 0) {
      await failTask(taskId, 'Insufficient content');
      return res.status(400).json({
        error: 'Insufficient content',
        message: 'Video breakdown has no topics to find readings for.'
      });
    }

    try {
      // Generate readings with parallel web search
      const startTime = Date.now();
      const readings = await generateReadings(videoData.title, videoData.breakdown);
      const generationTime = Date.now() - startTime;

      // Cache the result (UPSERT)
      await saveReadings(videoId, req.user!.id, readings);
      await completeTask(taskId);

      logger.info(`[POST /readings/generate] Generated and cached in ${generationTime}ms`);

      const response: ReadingsResponse = { readings };
      return res.status(201).json(response);
    } catch (error) {
      await failTask(taskId, error instanceof Error ? error.message : 'Generation failed');
      throw error;
    }
  })
);

/**
 * PATCH /videos/:videoId/readings/:readingId/status
 * Update reading completion status
 *
 * Request body: { completed: boolean }
 * Response: Updated reading object
 */
router.patch(
  '/videos/:videoId/readings/:readingId/status',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { videoId, readingId } = req.params;
    const { completed } = updateReadingStatusSchema.parse(req.body);

    const readingIdNum = parseInt(readingId, 10);
    if (isNaN(readingIdNum)) {
      return res.status(400).json({ error: 'Invalid reading ID' });
    }

    const updatedTopics = await updateReadingStatus(
      videoId,
      req.user!.id,
      readingIdNum,
      completed
    );

    if (!updatedTopics) {
      return res.status(404).json({
        error: 'Reading not found',
        message:
          'The specified reading does not exist or readings have not been generated.'
      });
    }

    // Find and return the updated reading
    const updatedReading = findReadingById(updatedTopics, readingIdNum);

    if (!updatedReading) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    logger.info(
      `[PATCH /readings/status] Reading ${readingIdNum} marked as ${completed ? 'completed' : 'incomplete'}`
    );

    return res.json(updatedReading);
  })
);

export default router;
