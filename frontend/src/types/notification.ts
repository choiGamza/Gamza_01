export type NotificationType = 'NOTICE' | 'REPLY' | 'HOLIDAY' | 'PROJECT' | 'CALENDAR' | 'SYSTEM';

export interface NotificationItem {
  id: number;
  recipientId: string;
  type: NotificationType | string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
  timeLabel: string;
}

export interface NotificationListResponse {
  unreadCount: number;
  items: NotificationItem[];
}
