export type ChatRoomType = 'PUBLIC' | 'DEPARTMENT' | 'DIRECT' | 'GROUP';

export type ChatMessageType = 'CHAT' | 'STICKER' | 'IMAGE' | 'SYSTEM';

export interface ParsedChatImage {
  fileId: number | null;
  url: string;
  downloadUrl: string;
  fileName: string;
  caption: string;
}

export interface ChatRoomMember {
  userId: string;
  userName: string;
  department: string;
  position: string;
  profileimg: string;
}

export interface ChatRoom {
  id: number;
  name: string;
  roomType: ChatRoomType;
  creatorId: string | null;
  canDelete: boolean;
  memberCount: number;
  members: ChatRoomMember[];
  lastMessage: string | null;
  lastMessageType: ChatMessageType | null;
  lastMessageTime: string;
  lastMessageIso: string;
}

export interface ChatRoomMessage {
  id: number;
  roomId: number;
  senderId: string;
  senderName: string;
  type: ChatMessageType;
  content: string;
  createdAt: string;
  time: string;
}

export interface ChatRoomEvent {
  event: 'NEW_MESSAGE' | 'ROOM_CREATED' | 'ROOM_UPDATED' | 'ROOM_DELETED';
  roomId: number;
  message?: ChatRoomMessage;
}

export interface ChatRoomCreatePayload {
  name?: string;
  memberIds: string[];
}

export interface WorkSticker {
  id: string;
  emoji: string;
  label: string;
  subtext: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}
