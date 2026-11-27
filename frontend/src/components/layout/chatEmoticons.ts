import type { ChatMessageType, ParsedChatImage, WorkSticker } from '@/types/chat';

export interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: string[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    label: '표정',
    icon: '😊',
    emojis: [
      '😀', '😄', '😁', '😆', '🥹', '😊', '😉', '😍',
      '🥳', '😎', '🤔', '🫡', '😅', '😂', '😭', '😮',
    ],
  },
  {
    id: 'work',
    label: '업무',
    icon: '💻',
    emojis: [
      '👍', '👏', '🙌', '🙏', '💪', '🔥', '✨', '🎉',
      '✅', '📌', '💡', '🚀', '💻', '📝', '📊', '⏰',
    ],
  },
  {
    id: 'reactions',
    label: '감정',
    icon: '❤️',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '💯', '⭐',
      '🫶', '🤝', '👌', '✌️', '👀', '💬', '📣', '🎁',
    ],
  },
  {
    id: 'food',
    label: '커피·식사',
    icon: '☕',
    emojis: [
      '☕', '🧋', '🍵', '🍰', '🍩', '🥪', '🍔', '🍕',
      '🍜', '🍣', '🍱', '🥗', '🍗', '🍺', '🥔', '🍟',
    ],
  },
];

export const WORK_STICKERS: WorkSticker[] = [
  {
    id: 'confirm',
    emoji: '🫡',
    label: '확인 완료!',
    subtext: 'ROGER THAT',
    bgClass: 'from-emerald-50 to-teal-100/90',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-800',
  },
  {
    id: 'thumbsup',
    emoji: '👍',
    label: '최고예요!',
    subtext: 'AWESOME',
    bgClass: 'from-indigo-50 to-blue-100/90',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-800',
  },
  {
    id: 'coffee',
    emoji: '☕',
    label: '커피 타임?',
    subtext: 'COFFEE BREAK',
    bgClass: 'from-amber-50 to-orange-100/90',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-900',
  },
  {
    id: 'congrats',
    emoji: '🎉',
    label: '고생했어요!',
    subtext: 'GREAT JOB',
    bgClass: 'from-rose-50 to-pink-100/90',
    borderClass: 'border-rose-200',
    textClass: 'text-rose-800',
  },
  {
    id: 'fighting',
    emoji: '🔥',
    label: '파이팅!',
    subtext: 'LET’S GO',
    bgClass: 'from-orange-50 to-red-100/90',
    borderClass: 'border-orange-200',
    textClass: 'text-orange-800',
  },
  {
    id: 'lunch',
    emoji: '🍽️',
    label: '점심 뭐 먹지?',
    subtext: 'LUNCH TIME',
    bgClass: 'from-sky-50 to-cyan-100/90',
    borderClass: 'border-sky-200',
    textClass: 'text-sky-800',
  },
  {
    id: 'thanks',
    emoji: '🙏',
    label: '감사합니다',
    subtext: 'THANK YOU',
    bgClass: 'from-violet-50 to-purple-100/90',
    borderClass: 'border-violet-200',
    textClass: 'text-violet-800',
  },
  {
    id: 'gamza',
    emoji: '🥔',
    label: '감자 코딩국!',
    subtext: 'GAMZA TEAM',
    bgClass: 'from-yellow-50 to-amber-100/90',
    borderClass: 'border-yellow-300',
    textClass: 'text-amber-900',
  },
];

export function encodeSticker(sticker: WorkSticker): string {
  return `STICKER:${sticker.id}|${sticker.emoji}|${sticker.label}`;
}

export function parseSticker(content: string): WorkSticker | null {
  if (!content || !content.startsWith('STICKER:')) {
    return null;
  }
  const body = content.slice('STICKER:'.length);
  const [id, emoji, label] = body.split('|');
  const found = WORK_STICKERS.find((s) => s.id === id);
  if (found) {
    return found;
  }
  return {
    id: id || 'custom',
    emoji: emoji || '✨',
    label: label || '스티커',
    subtext: 'STICKER',
    bgClass: 'from-indigo-50 to-violet-100/90',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-800',
  };
}

export function parseChatImage(content: string): ParsedChatImage | null {
  if (!content || !content.startsWith('IMAGE:')) {
    return null;
  }
  const body = content.slice('IMAGE:'.length);
  const parts = body.split('|');
  if (parts.length < 2) {
    return null;
  }
  const fileIdNum = Number(parts[0]);
  const fileId = Number.isFinite(fileIdNum) && fileIdNum > 0 ? fileIdNum : null;
  const url = parts[1] || (fileId ? `/api/files/${fileId}/view` : '');
  if (!url) {
    return null;
  }
  const fileName = parts[2] || 'image';
  const caption = parts.length > 3 ? parts.slice(3).join('|') : '';
  const downloadUrl = fileId ? `/api/files/${fileId}/download` : url;
  return { fileId, url, downloadUrl, fileName, caption };
}

export function formatLastMessagePreview(
  content: string | null,
  type?: ChatMessageType | null,
): string {
  if (!content) {
    return '아직 대화 내용이 없습니다.';
  }
  if (type === 'STICKER' || content.startsWith('STICKER:')) {
    const sticker = parseSticker(content);
    return sticker ? `${sticker.emoji} ${sticker.label}` : '[스티커]';
  }
  if (type === 'IMAGE' || content.startsWith('IMAGE:')) {
    const img = parseChatImage(content);
    return img?.caption ? `📷 ${img.caption}` : '📷 사진';
  }
  return content;
}
