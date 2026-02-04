import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import { z } from 'zod';
import {
  updateCollection,
  deleteCollection,
  getCollectionById,
  getCollectionVideos
} from './db';


const router = Router();

router.use(requireAuth as any);


const updateCollectionSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional()
});


/**
 * GET /collections/:id
 * Get a single collection with its details
 */
router.get('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const collection = await getCollectionById(id, req.user!.id);

  if (!collection) {
    return res.status(404).json({ error: 'Collection not found' });
  }

  return res.json(collection);
}));

/**
 * GET /collections/:id/videos
 * Get all videos in a collection
 */
router.get('/:id/videos', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const videos = await getCollectionVideos(id, req.user!.id);

  return res.json({ videos });
}));


/**
 * PUT /collections/:id
 * Update an existing collection (does NOT recalculate subject)
 */
router.put('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Validate request body
  const validated = updateCollectionSchema.parse(req.body);

  // Update collection (subject remains unchanged)
  const collection = await updateCollection(
    id,
    req.user!.id,
    validated.title,
    validated.description
  );

  if (!collection) {
    return res.status(404).json({ error: 'Collection not found' });
  }

  return res.json(collection);
}));

/**
 * DELETE /collections/:id
 * Delete a collection and all associated data
 */
router.delete('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const deleted = await deleteCollection(id, req.user!.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Collection not found' });
  }

  return res.status(204).send();
}));



export default router;
