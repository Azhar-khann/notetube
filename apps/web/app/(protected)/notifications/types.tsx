export interface Notification {
  id: string;
  type: 'goal_completed' | 'goal_deadline';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;

}