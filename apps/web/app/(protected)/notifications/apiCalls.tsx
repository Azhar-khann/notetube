import { Notification } from './types';

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

// Fetch all notifications for the user
export async function fetchNotifications(token: string): Promise<Notification[]> {
  
  const res = await fetch(`${baseUrl}/notifications`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to fetch notifications');
  }
  const data = await res.json();
  return data as Notification[];
  
}

// Mark a single notification as read
export async function markNotificationAsRead(token: string, notificationId: string): Promise<void> {
  
  const res = await fetch(`${baseUrl}/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to mark notification as read');
  }
  
  
  // Mock implementation
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`Marked notification ${notificationId} as read`);
      resolve();
    }, 300);
  });
}

// Mark all notifications as read
export async function markAllNotificationsAsRead(token: string): Promise<void> {
  
  const res = await fetch(`${baseUrl}/notifications/read-all`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.message || 'Failed to mark all notifications as read');
  }
  
  
  // Mock implementation
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log('Marked all notifications as read');
      resolve();
    }, 300);
  });
}

