import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import {
  createGoalSchema,
  updateGoalSchema,
  addVideosToGoalSchema
} from './types';
import {
  getGoalsByUserId,
  getGoalById,
  createGoal,
  updateGoal,
  deleteGoal,
  addVideosToGoal,
  removeVideoFromGoal,
  getCategoriesWithVideos
} from './db';

const router = Router();

router.use(requireAuth as any);

/**
 * GET /goals/categories-with-videos
 * Get all categories with nested collections and videos for video selector
 * Note: Must be defined BEFORE /:goalId to avoid param matching
 */
router.get('/categories-with-videos', tryCatchWrapper(async (req: AuthRequest, res) => {
  const categories = await getCategoriesWithVideos(req.user!.id);
  return res.json(categories);
}));

/**
 * GET /goals
 * Get all goals for the authenticated user
 */
router.get('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  const goals = await getGoalsByUserId(req.user!.id);
  return res.json(goals);
}));

/**
 * GET /goals/:goalId
 * Get a single goal by ID with full details
 */
router.get('/:goalId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { goalId } = req.params;
  const goal = await getGoalById(goalId, req.user!.id);

  if (!goal) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  return res.json(goal);
}));

/**
 * POST /goals
 * Create a new goal
 */
router.post('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  const validated = createGoalSchema.parse(req.body);

  const goalId = await createGoal(
    req.user!.id,
    validated.title,
    validated.description,
    validated.color,
    validated.targetDate,
    validated.videoIds
  );

  const goal = await getGoalById(goalId, req.user!.id);
  return res.status(201).json(goal);
}));

/**
 * PATCH /goals/:goalId
 * Update an existing goal's metadata
 */
router.patch('/:goalId', tryCatchWrapper(async (req: AuthRequest, res) => {

  const { goalId } = req.params;
  const validated = updateGoalSchema.parse(req.body);

  const updated = await updateGoal(goalId, req.user!.id, validated);

  if (!updated) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  const goal = await getGoalById(goalId, req.user!.id);
  return res.json(goal);
}));

/**
 * DELETE /goals/:goalId
 * Delete a goal (videos are not deleted, only unlinked)
 */
router.delete('/:goalId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { goalId } = req.params;
  const deleted = await deleteGoal(goalId, req.user!.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  return res.status(204).send();
}));

/**
 * POST /goals/:goalId/videos
 * Add videos to an existing goal
 */
router.post('/:goalId/videos', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { goalId } = req.params;
  const validated = addVideosToGoalSchema.parse(req.body);

  const addedCount = await addVideosToGoal(goalId, req.user!.id, validated.videoIds);

  if (addedCount === -1) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  const goal = await getGoalById(goalId, req.user!.id);
  return res.json(goal);
}));

/**
 * DELETE /goals/:goalId/videos/:videoId
 * Remove a video from a goal (does not delete the video)
 */
router.delete('/:goalId/videos/:videoId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { goalId, videoId } = req.params;
  const removed = await removeVideoFromGoal(goalId, videoId, req.user!.id);

  if (!removed) {
    return res.status(404).json({ error: 'Goal or video link not found' });
  }

  const goal = await getGoalById(goalId, req.user!.id);
  return res.json(goal);
}));

export default router;
