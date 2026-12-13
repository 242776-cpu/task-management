import { httpClient } from './httpClient';

export interface NotificationItem {
  id: string;
  userId: string;
  taskId?: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  data: NotificationItem[];
  notifications?: NotificationItem[];
  unreadCount: number;
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  const response = await httpClient.get<NotificationsResponse>('/notifications');
  return response.data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await httpClient.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await httpClient.patch('/notifications/read-all');
}
