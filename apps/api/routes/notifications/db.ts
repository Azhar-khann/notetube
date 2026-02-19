import { db } from '../../db';
import { notifications, goals, goalVideos, videos } from '../../db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { Notification } from './types';

/**
 * Get all notifications for a user
 * Returns notifications sorted by newest first
 */
export async function getNotificationsByUserId(userId: string): Promise<Notification[]> {
  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      message: notifications.message,
      createdAt: notifications.createdAt,
      isRead: notifications.isRead,
      resourceId: notifications.resourceId,
      resourceType: notifications.resourceType,
    })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
    .orderBy(desc(notifications.createdAt));

  return rows.map(row => ({
    id: row.id,
    type: row.type ?? '',
    title: row.title,
    message: row.message,
    timestamp: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    isRead: row.isRead ?? false,
    resourceId: row.resourceId ?? undefined,
    resourceType: row.resourceType ?? undefined,
  }));
}

/**
 * Mark a single notification as read
 * Returns the updated notification or null if not found
 */
export async function markNotificationAsRead(
  notificationId: string,
  userId: string
): Promise<Notification | null> {
  const [row] = await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      message: notifications.message,
      createdAt: notifications.createdAt,
      isRead: notifications.isRead,
    });

  if (!row) return null;

  return {
    id: row.id,
    type: row.type ?? '',
    title: row.title,
    message: row.message,
    timestamp: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    isRead: row.isRead ?? true,
  };
}

/**
 * Mark all notifications as read for a user
 * Idempotent operation
 */
export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
}

/**
 * Create a notification for a user
 */
export async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
  resourceId?: string,
  resourceType?: string
): Promise<Notification> {
  const [row] = await db
    .insert(notifications)
    .values({
      userId,
      type,
      title,
      message,
      resourceId: resourceId || null,
      resourceType: resourceType || null,
    })
    .returning({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      message: notifications.message,
      createdAt: notifications.createdAt,
      isRead: notifications.isRead,
      resourceId: notifications.resourceId,
      resourceType: notifications.resourceType,
    });

  return {
    id: row.id,
    type: row.type ?? '',
    title: row.title,
    message: row.message,
    timestamp: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    isRead: row.isRead ?? false,
    resourceId: row.resourceId ?? undefined,
    resourceType: row.resourceType ?? undefined,
  };
}

/**
 * Check if a notification already exists for a specific resource
 * Used to prevent duplicate notifications
 */
export async function notificationExists(
  userId: string,
  type: string,
  resourceId: string,
  resourceType: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(
      eq(notifications.userId, userId),
      eq(notifications.type, type),
      eq(notifications.resourceId, resourceId),
      eq(notifications.resourceType, resourceType)
    ))
    .limit(1);

  return !!row;
}

/**
 * Check for approaching deadlines and create reminder notifications
 * Called when user fetches notifications
 */
export async function checkAndSendDeadlineReminders(
  userId: string
): Promise<void> {
  // Find goals with deadline exactly 3 days away that are NOT completed
  const rows = await db
    .select({ id: goals.id, title: goals.title })
    .from(goals)
    .where(and(
      eq(goals.userId, userId),
      sql`${goals.targetDate} = CURRENT_DATE + INTERVAL '3 days'`,
      sql`(
        NOT EXISTS (SELECT 1 FROM goal_videos gv WHERE gv.goal_id = ${goals.id})
        OR EXISTS (
          SELECT 1
          FROM goal_videos gv
          JOIN videos v ON gv.video_id = v.id
          WHERE gv.goal_id = ${goals.id}
            AND v.completed = false
        )
      )`
    ));

  for (const goal of rows) {
    // Check if reminder already sent
    const exists = await notificationExists(
      userId,
      'goal_deadline',
      goal.id,
      'goal'
    );

    if (!exists) {
      await createNotification(
        userId,
        'goal_deadline',
        'Goal Deadline Approaching',
        `Your goal "${goal.title}" is due in 3 days`,
        goal.id,
        'goal'
      );
    }
  }
}

/**
 * Check for completed goals and create completion notifications
 * Called when user fetches notifications
 * A goal is considered complete when ALL videos have completed = true
 */
export async function checkAndSendGoalCompletionNotifications(
  userId: string
): Promise<void> {
  // Get all goals for the user
  const goalRows = await db
    .select({ id: goals.id, title: goals.title })
    .from(goals)
    .where(eq(goals.userId, userId));

  for (const goal of goalRows) {
    // Check video completion status for this goal
    const [stats] = await db
      .select({
        total: sql<number>`COUNT(*)::integer`,
        completed: sql<number>`COUNT(*) FILTER (WHERE ${videos.completed} = true)::integer`,
      })
      .from(goalVideos)
      .innerJoin(videos, eq(goalVideos.videoId, videos.id))
      .where(eq(goalVideos.goalId, goal.id));

    // Goal is complete if it has videos and all are completed
    if (stats.total > 0 && stats.completed === stats.total) {
      // Check if notification already exists
      const exists = await notificationExists(
        userId,
        'goal_completed',
        goal.id,
        'goal'
      );

      if (!exists) {
        await createNotification(
          userId,
          'goal_completed',
          'Goal Completed!',
          `Congratulations! You've completed your goal: "${goal.title}"`,
          goal.id,
          'goal'
        );
      }
    }
  }
}
