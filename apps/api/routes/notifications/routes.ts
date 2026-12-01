import { Router } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { tryCatchWrapper } from '../../lib/utils';
import logger from '../../lib/logger';
import {
  getNotificationsByUserId,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  checkAndSendDeadlineReminders,
  checkAndSendGoalCompletionNotifications
} from './db';
import { isDemoMode } from '../../lib/demoMode';

const router = Router();

/**
 * GET /notifications
 * Fetch all notifications for the authenticated user
 * Also checks for approaching goal deadlines and creates reminders
 */
router.get('/', tryCatchWrapper(async (req: AuthRequest, res) => {
  // The read-only demo shows the notifications it was seeded with and creates none.
  if (isDemoMode()) return res.json(await getNotificationsByUserId(req.user!.id));

  // Check for approaching deadlines and create reminder notifications
  try {
    await checkAndSendDeadlineReminders(req.user!.id);
  } catch (error) {
    logger.error('Failed to check deadline reminders:', error);
  }

  // Check for completed goals and create completion notifications
  try {
    await checkAndSendGoalCompletionNotifications(req.user!.id);
  } catch (error) {
    logger.error('Failed to check goal completion notifications:', error);
  }

  // Fetch all notifications
  const notifications = await getNotificationsByUserId(req.user!.id);
  return res.json(notifications);
}));

/**
 * PATCH /notifications/:notificationId/read
 * Mark a single notification as read
 */
router.patch('/:notificationId/read', tryCatchWrapper(async (req: AuthRequest, res) => {
  const { notificationId } = req.params;
  const notification = await markNotificationAsRead(notificationId, req.user!.id);
  logger.info('Marked notification as read:', notificationId);
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  return res.json(notification);
}));

/**
 * PATCH /notifications/read-all
 * Mark all notifications as read for the authenticated user
 */
router.patch('/read-all', tryCatchWrapper(async (req: AuthRequest, res) => {
  await markAllNotificationsAsRead(req.user!.id);
  return res.json({ message: 'All notifications marked as read' });
}));

export default router;
