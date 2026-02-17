import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import { getActiveTasks } from './db';

const router = Router();

router.use(requireAuth as any);

/**
 * GET /generation-tasks/active
 * Get active generation tasks for the current user
 *
 * Query params:
 *   type - Filter by task type (e.g. 'breakdown', 'quiz', 'add_video')
 *   videoId - Filter by video ID
 *
 * Returns 'processing' tasks + recently completed/errored tasks (last 30s)
 */
router.get(
  '/active',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const type = req.query.type as string | undefined;
    const videoId = req.query.videoId as string | undefined;

    const tasks = await getActiveTasks(req.user!.id, type, videoId);

    return res.json({ tasks });
  })
);

export default router;
