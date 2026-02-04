import { db } from '../../db';
import { goals, goalVideos, videos, collections, categories } from '../../db/schema';
import { eq, and, asc, desc, sql } from 'drizzle-orm';
import type {
  GoalResponse,
  GoalVideo,
  CategoryWithVideos,
  CollectionWithVideos,
  SelectableVideo
} from './types';

// ============================================
// Helper: Compute progress from videos
// ============================================
function computeGoalProgress(videos: GoalVideo[]): {
  totalVideos: number;
  completedVideos: number;
  progressPercentage: number;
  completed: boolean;
  completedAt?: string;
} {
  const totalVideos = videos.length;

  if (totalVideos === 0) {
    return { totalVideos: 0, completedVideos: 0, progressPercentage: 0, completed: false };
  }

  const totalDuration = videos.reduce((sum, v) => sum + v.duration, 0);
  const totalWatched = videos.reduce((sum, v) => sum + v.watchProgress, 0);

  const progressPercentage = totalDuration > 0
    ? Math.round((totalWatched / totalDuration) * 100)
    : 0;

  // Use server-authoritative completed field (set at 95% threshold)
  const completedVideos = videos.filter(v => v.completed).length;

  const completed = completedVideos === totalVideos && totalVideos > 0;

  // Find the most recent completedAt among completed videos (goal completion date)
  let completedAt: string | undefined;
  if (completed) {
    const completedDates = videos
      .filter(v => v.completedAt)
      .map(v => v.completedAt!);
    if (completedDates.length > 0) {
      completedAt = completedDates.sort().reverse()[0]; // Most recent
    }
  }

  return { totalVideos, completedVideos, progressPercentage, completed, completedAt };
}

/**
 * Fetch goal videos with collection info
 * Shared by getGoalsByUserId and getGoalById
 */
async function fetchGoalVideos(goalId: string): Promise<GoalVideo[]> {
  const rows = await db
    .select({
      id: videos.id,
      title: videos.title,
      duration: videos.duration,
      watchProgress: videos.watchProgress,
      youtubeId: videos.youtubeVideoId,
      collectionId: videos.collectionId,
      collectionTitle: collections.title,
      completed: videos.completed,
      completedAt: videos.completedAt,
    })
    .from(goalVideos)
    .innerJoin(videos, eq(goalVideos.videoId, videos.id))
    .innerJoin(collections, eq(videos.collectionId, collections.id))
    .where(eq(goalVideos.goalId, goalId))
    .orderBy(asc(goalVideos.addedAt));

  return rows.map(v => ({
    id: v.id,
    title: v.title,
    duration: v.duration,
    watchProgress: v.watchProgress,
    youtubeId: v.youtubeId,
    collectionId: v.collectionId,
    collectionTitle: v.collectionTitle ?? '',
    completed: v.completed,
    completedAt: v.completed && v.completedAt
      ? (v.completedAt instanceof Date ? v.completedAt.toISOString() : String(v.completedAt))
      : undefined,
  }));
}

// ============================================
// Get all goals for user
// ============================================
export async function getGoalsByUserId(
  userId: string
): Promise<GoalResponse[]> {
  const goalRows = await db
    .select({
      id: goals.id,
      title: goals.title,
      description: goals.description,
      color: goals.color,
      targetDate: goals.targetDate,
      createdAt: goals.createdAt,
      updatedAt: goals.updatedAt,
    })
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.createdAt));

  const goalsWithVideos: GoalResponse[] = await Promise.all(
    goalRows.map(async (goal) => {
      const goalVideoList = await fetchGoalVideos(goal.id);
      const progress = computeGoalProgress(goalVideoList);

      return {
        id: goal.id,
        title: goal.title,
        description: goal.description || undefined,
        color: goal.color,
        targetDate: goal.targetDate,
        createdAt: goal.createdAt instanceof Date ? goal.createdAt.toISOString() : String(goal.createdAt ?? ''),
        lastUpdated: goal.updatedAt instanceof Date ? goal.updatedAt.toISOString() : String(goal.updatedAt ?? ''),
        videos: goalVideoList,
        totalVideos: progress.totalVideos,
        completedVideos: progress.completedVideos,
        progressPercentage: progress.progressPercentage,
        completed: progress.completed,
        completedAt: progress.completedAt,
      };
    })
  );

  return goalsWithVideos;
}

// ============================================
// Get single goal by ID
// ============================================
export async function getGoalById(
  goalId: string,
  userId: string
): Promise<GoalResponse | null> {
  const [goal] = await db
    .select({
      id: goals.id,
      title: goals.title,
      description: goals.description,
      color: goals.color,
      targetDate: goals.targetDate,
      createdAt: goals.createdAt,
      updatedAt: goals.updatedAt,
    })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));

  if (!goal) return null;

  const goalVideoList = await fetchGoalVideos(goalId);
  const progress = computeGoalProgress(goalVideoList);

  return {
    id: goal.id,
    title: goal.title,
    description: goal.description || undefined,
    color: goal.color,
    targetDate: goal.targetDate,
    createdAt: goal.createdAt instanceof Date ? goal.createdAt.toISOString() : String(goal.createdAt ?? ''),
    lastUpdated: goal.updatedAt instanceof Date ? goal.updatedAt.toISOString() : String(goal.updatedAt ?? ''),
    videos: goalVideoList,
    totalVideos: progress.totalVideos,
    completedVideos: progress.completedVideos,
    progressPercentage: progress.progressPercentage,
    completed: progress.completed,
    completedAt: progress.completedAt,
  };
}

// ============================================
// Create new goal
// ============================================
export async function createGoal(
  userId: string,
  title: string,
  description: string | undefined,
  color: string,
  targetDate: string,
  videoIds: string[]
): Promise<string> {
  const [goalRow] = await db
    .insert(goals)
    .values({
      userId,
      title,
      description: description || null,
      color,
      targetDate,
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: goals.id });

  const goalId = goalRow.id;

  // Link videos to goal (verify ownership)
  if (videoIds.length > 0) {
    for (const videoId of videoIds) {
      const [videoCheck] = await db
        .select({ id: videos.id })
        .from(videos)
        .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

      if (videoCheck) {
        await db
          .insert(goalVideos)
          .values({ goalId, videoId, addedAt: sql`CURRENT_TIMESTAMP` })
          .onConflictDoNothing({ target: [goalVideos.goalId, goalVideos.videoId] });
      }
    }
  }

  return goalId;
}

// ============================================
// Update goal
// ============================================
export async function updateGoal(
  goalId: string,
  userId: string,
  data: {
    title?: string;
    description?: string;
    color?: string;
    targetDate?: string;
  }
): Promise<boolean> {
  const { title, description, color, targetDate } = data;

  const result = await db
    .update(goals)
    .set({
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(color !== undefined ? { color } : {}),
      ...(targetDate !== undefined ? { targetDate } : {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning({ id: goals.id });

  return result.length > 0;
}

// ============================================
// Delete goal
// ============================================
export async function deleteGoal(
  goalId: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning({ id: goals.id });

  return result.length > 0;
}

// ============================================
// Add videos to goal
// ============================================
export async function addVideosToGoal(
  goalId: string,
  userId: string,
  videoIds: string[]
): Promise<number> {
  // Verify goal ownership
  const [goalCheck] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));

  if (!goalCheck) return -1; // Goal not found

  let addedCount = 0;

  for (const videoId of videoIds) {
    // Verify video ownership
    const [videoCheck] = await db
      .select({ id: videos.id })
      .from(videos)
      .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

    if (videoCheck) {
      const result = await db
        .insert(goalVideos)
        .values({ goalId, videoId, addedAt: sql`CURRENT_TIMESTAMP` })
        .onConflictDoNothing({ target: [goalVideos.goalId, goalVideos.videoId] })
        .returning({ id: goalVideos.id });

      if (result.length > 0) addedCount++;
    }
  }

  // Update goal's updated_at timestamp
  await db
    .update(goals)
    .set({ updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(goals.id, goalId));

  return addedCount;
}

// ============================================
// Remove video from goal
// ============================================
export async function removeVideoFromGoal(
  goalId: string,
  videoId: string,
  userId: string
): Promise<boolean> {
  // Verify goal ownership
  const [goalCheck] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));

  if (!goalCheck) return false;

  const result = await db
    .delete(goalVideos)
    .where(and(eq(goalVideos.goalId, goalId), eq(goalVideos.videoId, videoId)))
    .returning({ id: goalVideos.id });

  // Update goal's updated_at timestamp
  await db
    .update(goals)
    .set({ updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(goals.id, goalId));

  return result.length > 0;
}

// ============================================
// Get categories with videos (for video selector)
// ============================================
export async function getCategoriesWithVideos(
  userId: string
): Promise<CategoryWithVideos[]> {
  const categoryRows = await db
    .select({ id: categories.id, name: categories.name, color: categories.color })
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(asc(categories.name));

  const categoriesWithVideos: CategoryWithVideos[] = await Promise.all(
    categoryRows.map(async (category) => {
      const collectionRows = await db
        .select({ id: collections.id, title: collections.title })
        .from(collections)
        .where(and(eq(collections.categoryId, category.id), eq(collections.userId, userId)))
        .orderBy(desc(collections.lastActivity));

      const collectionsWithVideos: CollectionWithVideos[] = await Promise.all(
        collectionRows.map(async (collection) => {
          const videoRows = await db
            .select({
              id: videos.id,
              title: videos.title,
              duration: videos.duration,
              watchProgress: videos.watchProgress,
              youtubeId: videos.youtubeVideoId,
              collectionId: videos.collectionId,
              collectionTitle: collections.title,
            })
            .from(videos)
            .innerJoin(collections, eq(videos.collectionId, collections.id))
            .where(and(eq(videos.collectionId, collection.id), eq(videos.userId, userId)))
            .orderBy(asc(videos.createdAt));

          return {
            id: collection.id,
            title: collection.title ?? '',
            videos: videoRows.map(v => ({
              id: v.id,
              title: v.title,
              duration: v.duration,
              watchProgress: v.watchProgress,
              youtubeId: v.youtubeId,
              collectionId: v.collectionId,
              collectionTitle: v.collectionTitle ?? '',
            })) as SelectableVideo[],
          };
        })
      );

      return {
        id: category.id,
        name: category.name,
        color: category.color,
        collections: collectionsWithVideos,
      };
    })
  );

  return categoriesWithVideos;
}
