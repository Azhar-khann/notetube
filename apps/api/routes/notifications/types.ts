import { z } from 'zod';

// Zod schema for notification type validation
export const notificationTypeSchema = z.enum([
  'goal_completed',
  'goal_deadline'
]);

export type NotificationType = z.infer<typeof notificationTypeSchema>;

// TypeScript interface for Notification (matches frontend types)
export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string; // ISO format
  isRead: boolean;
  resourceId?: string;
  resourceType?: string;
}

// Database row interface (snake_case from database)
export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  resource_id?: string;
  resource_type?: string;
  created_at: Date;
}
