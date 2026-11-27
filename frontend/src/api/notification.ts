import { apiClient } from './client';
import type { NotificationItem, NotificationListResponse } from '@/types/notification';

export async function fetchNotifications(): Promise<NotificationListResponse> {
  const res = await apiClient.get<{ data: NotificationListResponse }>('/api/notifications');
  return res.data.data;
}

export async function markNotificationRead(id: number): Promise<NotificationItem> {
  const res = await apiClient.put<{ data: NotificationItem }>(`/api/notifications/${id}/read`);
  return res.data.data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.put('/api/notifications/read-all');
}

export async function deleteNotification(id: number): Promise<void> {
  await apiClient.delete(`/api/notifications/${id}`);
}

export async function clearAllNotifications(): Promise<void> {
  await apiClient.delete('/api/notifications');
}
