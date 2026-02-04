import { db } from '../../db';
import { categories, collections, videos, quiz } from '../../db/schema';
import { eq, and, asc, desc, sql } from 'drizzle-orm';
import type {
  CategoryBase,
  Collection,
  CategoryWithCollections
} from './types';

/**
 * Get all categories with nested collections for a user
 * Includes aggregated video counts, quiz stats, and last activity
 */
export async function getCategoriesWithCollections(
  userId: string
): Promise<CategoryWithCollections[]> {
  // First get all categories for the user
  const categoryRows = await db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      color: categories.color,
      position: categories.position,
    })
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(asc(categories.position));

  // For each category, get collections with aggregated data
  const categoriesWithCollections: CategoryWithCollections[] = await Promise.all(
    categoryRows.map(async (category) => {
      const collectionRows = await db
        .select({
          id: collections.id,
          title: collections.title,
          description: collections.description,
          subject: collections.subject,
          lastActivity: sql<string>`to_char(${collections.lastActivity}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
          videoCount: sql<number>`COUNT(DISTINCT ${videos.id})::integer`,
          completedVideos: sql<number>`COUNT(DISTINCT CASE WHEN ${videos.completed} = true THEN ${videos.id} END)::integer`,
          totalQuizzes: sql<number>`COUNT(DISTINCT ${quiz.videoId})::integer`,
          quizzesCompleted: sql<number>`COUNT(DISTINCT CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.videoId} END)::integer`,
          overallQuizScore: sql<number | null>`CASE
            WHEN COUNT(DISTINCT CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.videoId} END) > 0
            THEN (
              SUM(CASE WHEN ${quiz.isSubmitted} = true THEN ${quiz.score} ELSE 0 END)::float /
              SUM(CASE WHEN ${quiz.isSubmitted} = true THEN (SELECT SUM(jsonb_array_length(t->'questions')) FROM jsonb_array_elements(${quiz.topics}::jsonb) AS t) ELSE 0 END)::float * 100
            )::integer
            ELSE NULL
          END`,
        })
        .from(collections)
        .leftJoin(videos, eq(collections.id, videos.collectionId))
        .leftJoin(quiz, eq(videos.id, quiz.videoId))
        .where(and(eq(collections.categoryId, category.id), eq(collections.userId, userId)))
        .groupBy(collections.id, collections.title, collections.description, collections.subject, collections.lastActivity)
        .orderBy(desc(collections.lastActivity));

      // For each collection, get last watched video
      const collectionsWithLastVideo: Collection[] = await Promise.all(
        collectionRows.map(async (collection) => {
          const [lastVideo] = await db
            .select({
              id: videos.id,
              title: videos.title,
              duration: videos.duration,
              watchProgress: videos.watchProgress,
            })
            .from(videos)
            .where(eq(videos.collectionId, collection.id))
            .orderBy(desc(videos.updatedAt))
            .limit(1);

          return {
            id: collection.id,
            title: collection.title ?? '',
            description: collection.description ?? '',
            subject: collection.subject ?? '',
            videoCount: collection.videoCount,
            completedVideos: collection.completedVideos,
            overallQuizScore: collection.overallQuizScore ?? undefined,
            quizzesCompleted: collection.quizzesCompleted,
            totalQuizzes: collection.totalQuizzes,
            lastActivity: collection.lastActivity ?? '',
            lastWatchedVideo: lastVideo ? {
              id: lastVideo.id,
              title: lastVideo.title,
              duration: lastVideo.duration,
              watchProgress: lastVideo.watchProgress,
            } : undefined,
          };
        })
      );

      return {
        id: category.id,
        name: category.name,
        description: category.description ?? '',
        color: category.color,
        position: category.position ?? 0,
        collections: collectionsWithLastVideo,
      };
    })
  );

  return categoriesWithCollections;
}

/**
 * Create a new category for a user
 */
export async function createCategory(
  userId: string,
  name: string,
  description: string,
  color: string
): Promise<CategoryBase & { position: number }> {
  // Get the next position for this user's categories
  const [posRow] = await db
    .select({ nextPosition: sql<number>`COALESCE(MAX(${categories.position}), -1) + 1` })
    .from(categories)
    .where(eq(categories.userId, userId));

  const nextPosition = posRow.nextPosition;

  const [row] = await db
    .insert(categories)
    .values({
      userId,
      name,
      description,
      color,
      position: nextPosition,
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      color: categories.color,
      position: categories.position,
      createdAt: categories.createdAt,
      updatedAt: categories.updatedAt,
    });

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    color: row.color,
    position: row.position ?? 0,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Update an existing category
 */
export async function updateCategory(
  categoryId: string,
  userId: string,
  name?: string,
  description?: string,
  color?: string
): Promise<CategoryBase | null> {
  const [row] = await db
    .update(categories)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(color !== undefined ? { color } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .returning({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      color: categories.color,
      createdAt: categories.createdAt,
      updatedAt: categories.updatedAt,
    });

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    color: row.color,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt ?? ''),
  };
}

/**
 * Create a new collection within a category
 */
export async function createCollection(
  userId: string,
  categoryId: string,
  title: string,
  description: string,
  subject: string
): Promise<{ id: string; title: string; description: string; subject: string; categoryId: string }> {
  const [row] = await db
    .insert(collections)
    .values({
      userId,
      categoryId,
      title,
      description,
      subject,
      lastActivity: sql`CURRENT_TIMESTAMP`,
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({
      id: collections.id,
      title: collections.title,
      description: collections.description,
      subject: collections.subject,
      categoryId: collections.categoryId,
    });

  return {
    id: row.id,
    title: row.title ?? '',
    description: row.description ?? '',
    subject: row.subject ?? '',
    categoryId: row.categoryId,
  };
}

/**
 * Delete a category
 * Collections in this category will have category_id set to NULL (CASCADE)
 */
export async function deleteCategory(
  categoryId: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .returning({ id: categories.id });

  return result.length > 0;
}

/**
 * Reorder categories by updating their positions
 */
export async function reorderCategories(
  userId: string,
  positions: { id: string; position: number }[]
): Promise<void> {
  for (const { id, position } of positions) {
    await db
      .update(categories)
      .set({ position, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(and(eq(categories.id, id), eq(categories.userId, userId)));
  }
}
