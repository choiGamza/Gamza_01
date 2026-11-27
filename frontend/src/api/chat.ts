import { apiClient } from './client';
import type {
  ChatMessageType,
  ChatRoom,
  ChatRoomCreatePayload,
  ChatRoomMessage,
} from '@/types/chat';

export async function fetchChatRooms(): Promise<ChatRoom[]> {
  const res = await apiClient.get<{ data?: ChatRoom[] }>('/api/chat/rooms');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function createChatRoom(payload: ChatRoomCreatePayload): Promise<ChatRoom> {
  const res = await apiClient.post<{ data: ChatRoom }>('/api/chat/rooms', {
    name: payload.name?.trim() ?? '',
    memberIds: payload.memberIds,
  });
  return res.data.data;
}

export async function fetchRoomMessages(roomId: number): Promise<ChatRoomMessage[]> {
  const res = await apiClient.get<{ data?: ChatRoomMessage[] }>(
    `/api/chat/rooms/${roomId}/messages`,
  );
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function sendRoomMessageRest(
  roomId: number,
  content: string,
  type: ChatMessageType = 'CHAT',
): Promise<ChatRoomMessage> {
  const res = await apiClient.post<{ data: ChatRoomMessage }>(
    `/api/chat/rooms/${roomId}/messages`,
    { type, content },
  );
  return res.data.data;
}

export async function sendRoomImageMessage(
  roomId: number,
  file: File,
  caption?: string,
): Promise<ChatRoomMessage> {
  const formData = new FormData();
  formData.append('file', file);
  if (caption && caption.trim()) {
    formData.append('caption', caption.trim());
  }
  const res = await apiClient.post<{ data: ChatRoomMessage }>(
    `/api/chat/rooms/${roomId}/images`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data.data;
}

export async function inviteChatMembers(roomId: number, memberIds: string[]): Promise<ChatRoom> {
  const res = await apiClient.post<{ data: ChatRoom }>(`/api/chat/rooms/${roomId}/members`, {
    memberIds,
  });
  return res.data.data;
}

export async function leaveChatRoom(roomId: number): Promise<void> {
  await apiClient.delete(`/api/chat/rooms/${roomId}/leave`);
}

export async function deleteChatRoom(roomId: number): Promise<void> {
  await apiClient.delete(`/api/chat/rooms/${roomId}`);
}
