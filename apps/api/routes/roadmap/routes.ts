import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import {
  createRoadmapSchema,
  updateRoadmapSchema,
  addTopicSchema,
  updateTopicSchema,
  toggleTopicCompletionSchema,
  reorderTopicSchema,
  addResourceSchema,
  updateResourceSchema,
  toggleResourceCompletionSchema
} from './types';
import {
  createRoadmap,
  getAllRoadmaps,
  getRoadmapById,
  updateRoadmap,
  deleteRoadmap,
  addTopic,
  updateTopic,
  deleteTopic,
  toggleTopicCompletion,
  reorderTopic,
  addResource,
  updateResource,
  deleteResource,
  toggleResourceCompletion
} from './db';
import { generateRoadmap } from './services/generateRoadmap';

const router = Router();

// Apply authentication to all routes
router.use(requireAuth as any);

/**
 * GET /api/roadmaps
 * Fetch all roadmaps for the authenticated user (summary view)
 */
router.get('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  const roadmaps = await getAllRoadmaps(req.user!.id);
  return res.json(roadmaps);
}));

/**
 * POST /api/roadmaps
 * Create a new roadmap from user prompt
 * Synchronous - waits for LLM generation before returning (10-30 seconds)
 */
router.post('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  logger.info('Creating roadmap for userId:', req.user!.id);

  // Validate request
  const validated = createRoadmapSchema.parse(req.body);

  // Generate roadmap content using LLM (this can take 10-30 seconds)
  const roadmapContent = await generateRoadmap(validated.prompt);

  // Save to database
  const roadmapId = await createRoadmap(req.user!.id, roadmapContent);

  logger.info('Roadmap created successfully:', roadmapId);

  return res.status(201).json({ roadmapId });
}));

/**
 * GET /api/roadmaps/:roadmapId
 * Fetch a single roadmap with full details
 */
router.get('/:roadmapId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId } = req.params;

  const roadmap = await getRoadmapById(roadmapId, req.user!.id);

  if (!roadmap) {
    return res.status(404).json({ error: 'Roadmap not found' });
  }

  return res.json(roadmap);
}));

/**
 * PATCH /api/roadmaps/:roadmapId
 * Update a roadmap's title
 */
router.patch('/:roadmapId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId } = req.params;
  const validated = updateRoadmapSchema.parse(req.body);

  const updated = await updateRoadmap(roadmapId, req.user!.id, validated.title);

  if (!updated) {
    return res.status(404).json({ error: 'Roadmap not found' });
  }

  return res.json(updated);
}));

/**
 * DELETE /api/roadmaps/:roadmapId
 * Delete a roadmap
 */
router.delete('/:roadmapId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId } = req.params;

  const deleted = await deleteRoadmap(roadmapId, req.user!.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Roadmap not found' });
  }
 
  return res.status(204).send();
}));

// ============================================================================
// Topic Management Routes
// ============================================================================

/**
 * POST /api/roadmaps/:roadmapId/topics
 * Add a new topic to a roadmap
 */
router.post('/:roadmapId/topics', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId } = req.params;
  const validated = addTopicSchema.parse(req.body);

  const topic = await addTopic(
    roadmapId,
    req.user!.id,
    validated.name,
    validated.overview,
    validated.duration
  );

  if (!topic) {
    return res.status(404).json({ error: 'Roadmap not found' });
  }

  return res.status(201).json(topic);
}));

/**
 * PATCH /api/roadmaps/:roadmapId/topics/:topicId
 * Update a topic
 */
router.patch('/:roadmapId/topics/:topicId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId, topicId } = req.params;
  const validated = updateTopicSchema.parse(req.body);

  const topic = await updateTopic(
    roadmapId,
    topicId,
    req.user!.id,
    validated.name,
    validated.overview,
    validated.duration
  );

  if (!topic) {
    return res.status(404).json({ error: 'Roadmap or topic not found' });
  }

  return res.json(topic);
}));

/**
 * DELETE /api/roadmaps/:roadmapId/topics/:topicId
 * Delete a topic
 */
router.delete('/:roadmapId/topics/:topicId', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId, topicId } = req.params;

  const deleted = await deleteTopic(roadmapId, topicId, req.user!.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Roadmap or topic not found' });
  }

  return res.status(204).send();
}));

/**
 * PATCH /api/roadmaps/:roadmapId/topics/:topicId/completion
 * Toggle topic completion status
 */
router.patch('/:roadmapId/topics/:topicId/completion', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId, topicId } = req.params;
  const validated = toggleTopicCompletionSchema.parse(req.body);

  const result = await toggleTopicCompletion(
    roadmapId,
    topicId,
    req.user!.id,
    validated.completed
  );

  if (!result) {
    return res.status(404).json({ error: 'Roadmap or topic not found' });
  }

  return res.json(result);
}));

/**
 * PATCH /api/roadmaps/:roadmapId/topics/:topicId/position
 * Reorder a topic to a new position
 */
router.patch('/:roadmapId/topics/:topicId/position', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId, topicId } = req.params;
  const validated = reorderTopicSchema.parse(req.body);

  const topic = await reorderTopic(
    roadmapId,
    topicId,
    req.user!.id,
    validated.position
  );

  if (!topic) {
    return res.status(404).json({ error: 'Roadmap or topic not found' });
  }

  return res.json(topic);
}));

// ============================================================================
// Resource Management Routes
// ============================================================================

/**
 * POST /api/roadmaps/:roadmapId/topics/:topicId/resources
 * Add a new resource to a topic
 */
router.post('/:roadmapId/topics/:topicId/resources', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { roadmapId, topicId } = req.params;
  const validated = addResourceSchema.parse(req.body);

  const resource = await addResource(
    roadmapId,
    topicId,
    req.user!.id,
    validated
  );

  if (!resource) {
    return res.status(404).json({ error: 'Roadmap or topic not found' });
  }

  return res.status(201).json(resource);
}));

/**
 * PATCH /api/roadmaps/:roadmapId/topics/:topicId/resources/:resourceId
 * Update a resource
 */
router.patch('/:roadmapId/topics/:topicId/resources/:resourceId',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { roadmapId, topicId, resourceId } = req.params;
    const validated = updateResourceSchema.parse(req.body);

    const resource = await updateResource(
      roadmapId,
      topicId,
      resourceId,
      req.user!.id,
      validated
    );

    if (!resource) {
      return res.status(404).json({ error: 'Roadmap, topic, or resource not found' });
    }

    return res.json(resource);
  })
);

/**
 * DELETE /api/roadmaps/:roadmapId/topics/:topicId/resources/:resourceId
 * Delete a resource
 */
router.delete('/:roadmapId/topics/:topicId/resources/:resourceId',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { roadmapId, topicId, resourceId } = req.params;

    const deleted = await deleteResource(
      roadmapId,
      topicId,
      resourceId,
      req.user!.id
    );

    if (!deleted) {
      return res.status(404).json({ error: 'Roadmap, topic, or resource not found' });
    }

    return res.status(204).send();
  })
);

/**
 * PATCH /api/roadmaps/:roadmapId/topics/:topicId/resources/:resourceId/completion
 * Toggle resource completion status
 */
router.patch('/:roadmapId/topics/:topicId/resources/:resourceId/completion',
  tryCatchWrapper(async (req: AuthRequest, res) => {
    const { roadmapId, topicId, resourceId } = req.params;
    const validated = toggleResourceCompletionSchema.parse(req.body);

    const result = await toggleResourceCompletion(
      roadmapId,
      topicId,
      resourceId,
      req.user!.id,
      validated.completed
    );

    if (!result) {
      return res.status(404).json({ error: 'Roadmap, topic, or resource not found' });
    }

    return res.json(result);
  })
);

export default router;
