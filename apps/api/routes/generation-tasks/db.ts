import { db } from '../../db';
import { generationTasks } from '../../db/schema';
import { eq, and, gt, or, sql, inArray } from 'drizzle-orm';

export interface Task {
  id: string;
  type: string;
  videoId: string | null;
  currentStep: string | null;
  status: string;
  result: unknown;
  errorMessage: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

/**
 * Create a new generation task
 */
export async function createTask(
  userId: string,
  type: string,
  videoId?: string
): Promise<string> {
  const [row] = await db
    .insert(generationTasks)
    .values({
      userId,
      type,
      videoId: videoId ?? null,
      status: 'processing',
      createdAt: sql`CURRENT_TIMESTAMP`,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .returning({ id: generationTasks.id });

  return row.id;
}

/**
 * Update the current step of a task
 */
export async function updateTaskStep(
  taskId: string,
  step: string
): Promise<void> {
  await db
    .update(generationTasks)
    .set({
      currentStep: step,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(generationTasks.id, taskId));
}

/**
 * Mark a task as completed
 */
export async function completeTask(
  taskId: string,
  result?: object
): Promise<void> {
  await db
    .update(generationTasks)
    .set({
      status: 'completed',
      result: result ?? null,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(generationTasks.id, taskId));
}

/**
 * Mark a task as failed
 */
export async function failTask(
  taskId: string,
  errorMessage: string
): Promise<void> {
  await db
    .update(generationTasks)
    .set({
      status: 'error',
      errorMessage,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(generationTasks.id, taskId));
}

/**
 * Mark all processing tasks as error on server startup.
 * If the server crashed/restarted, any in-flight tasks are dead.
 */
export async function cleanupOrphanedTasks(): Promise<number> {
  const result = await db
    .update(generationTasks)
    .set({
      status: 'error',
      errorMessage: 'Server restarted during processing',
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(generationTasks.status, 'processing'))
    .returning({ id: generationTasks.id });

  return result.length;
}

/**
 * Get active tasks for a user.
 * Returns:
 * - All 'processing' tasks (not older than 10 minutes)
 * - 'completed' or 'error' tasks from the last 30 seconds (so frontend can detect completion)
 *
 * Also cleans up stale tasks (older than 10 minutes still in 'processing') as a side-effect.
 */
export async function getActiveTasks(
  userId: string,
  type?: string,
  videoId?: string
): Promise<Task[]> {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);

  // Clean up stale processing tasks
  await db
    .update(generationTasks)
    .set({
      status: 'error',
      errorMessage: 'Task timed out',
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(
      and(
        eq(generationTasks.userId, userId),
        eq(generationTasks.status, 'processing'),
        sql`${generationTasks.createdAt} < ${tenMinutesAgo}`
      )
    );

  // Build conditions
  const conditions = [
    eq(generationTasks.userId, userId),
    or(
      // Processing tasks not older than 10 minutes
      and(
        eq(generationTasks.status, 'processing'),
        gt(generationTasks.createdAt, tenMinutesAgo)
      ),
      // Recently completed/errored tasks
      and(
        inArray(generationTasks.status, ['completed', 'error']),
        gt(generationTasks.updatedAt, thirtySecondsAgo)
      )
    ),
  ];

  if (type) {
    conditions.push(eq(generationTasks.type, type));
  }

  if (videoId) {
    conditions.push(eq(generationTasks.videoId, videoId));
  }

  const rows = await db
    .select({
      id: generationTasks.id,
      type: generationTasks.type,
      videoId: generationTasks.videoId,
      currentStep: generationTasks.currentStep,
      status: generationTasks.status,
      result: generationTasks.result,
      errorMessage: generationTasks.errorMessage,
      createdAt: generationTasks.createdAt,
      updatedAt: generationTasks.updatedAt,
    })
    .from(generationTasks)
    .where(and(...conditions));

  return rows;
}
