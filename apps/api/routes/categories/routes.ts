import { Router } from 'express';
import { requireAuth, AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import { z } from 'zod';
import {
  getCategoriesWithCollections,
  createCategory,
  updateCategory,
  deleteCategory,
  createCollection,
  reorderCategories,
} from './db';
import { determineSubject } from '../../shared/services/determineSubject';

const router = Router();

router.use(requireAuth as any);

// Validation schemas
const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/) // Hex color validation
});

const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional()
});

const reorderCategoriesSchema = z.object({
  positions: z.array(z.object({
    id: z.string().uuid(),
    position: z.number().int().min(0)
  }))
});


// Validation schemas
const createCollectionSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000)
});

const updateCollectionSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional()
});

/**
 * GET /categories
 * Returns all categories with nested collections for the user
 */
router.get('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  const categories = await getCategoriesWithCollections(req.user!.id);

  return res.json(categories);
}));

/**
 * POST /categories
 * Create a new category
 */
router.post('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  // Validate request body
  const validated = createCategorySchema.parse(req.body);

  const category = await createCategory(
    req.user!.id,
    validated.name,
    validated.description,
    validated.color
  );

  return res.status(201).json(category);
}));

/**
 * POST /categories/:categoryId/collections
 * Create a new collection within a category
 * Calls LLM to determine subject based on title and description
 */
router.post('/:categoryId/collections', tryCatchWrapper(async (req: AuthRequest, res) => {
  logger.info("Creating collection for userId:", req.user!.id);
  const { categoryId } = req.params;

  // Validate request body
  const validated = createCollectionSchema.parse(req.body);

  // Call LLM to determine subject
  const subject = await determineSubject(validated.title, validated.description);

  // Create collection in database
  const collection = await createCollection(
    req.user!.id,
    categoryId,
    validated.title,
    validated.description,
    subject
  );

  return res.status(201).json(collection);
}));

/**
 * PUT /categories/reorder
 * Update positions for multiple categories
 */
router.put('/reorder', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { positions } = reorderCategoriesSchema.parse(req.body);
  await reorderCategories(req.user!.id, positions);
  return res.json({ success: true });
}));

/**
 * PUT /categories/:id
 * Update an existing category
 */
router.put('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Validate request body
  const validated = updateCategorySchema.parse(req.body);

  const category = await updateCategory(
    id,
    req.user!.id,
    validated.name,
    validated.description,
    validated.color
  );

  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  return res.json(category);
}));

/**
 * DELETE /categories/:id
 * Delete a category (collections will have category_id set to NULL)
 */
router.delete('/:id', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const deleted = await deleteCategory(id, req.user!.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Category not found' });
  }

  return res.status(204).send();
}));

export default router;
