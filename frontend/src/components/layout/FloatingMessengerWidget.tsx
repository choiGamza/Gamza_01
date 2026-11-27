import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { useLocation } from 'react-router-dom';
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  Download,
  Globe,
  ImagePlus,
  Loader2,
  LogOut,
  Maximize2,
  MessageCircle,
  Minimize2,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  WifiOff,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  createChatRoom,
  deleteChatRoom,
  fetchChatRooms,
  fetchRoomMessages,
  inviteChatMembers,
  leaveChatRoom,
  sendRoomImageMessage,
  sendRoomMessageRest,
} from '@/api/chat';
import { extractErrorMessage } from '@/api/client';
import { fetchMembers, getMemberAvatarUrl } from '@/api/organization';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/types/auth';
import type {
  ChatMessageType,
  ChatRoom,
  ChatRoomEvent,
  ChatRoomMessage,
  ParsedChatImage,
  WorkSticker,
} from '@/types/chat';
import {
  EMOJI_CATEGORIES,
  WORK_STICKERS,
  encodeSticker,
  formatLastMessagePreview,
  parseChatImage,
  parseSticker,
} from './chatEmoticons';

type ConnectionState = 'connecting' | 'connected' | 'error';
type ViewMode = 'list' | 'create' | 'room';
type PickerTab = 'emoji' | 'sticker';
type ConfirmAction = 'delete' | 'leave' | null;

const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_CHAT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function getRoomTypeBadge(roomType: ChatRoom['roomType']) {
  switch (roomType) {
    case 'PUBLIC':
      return { label: '전사', className: 'bg-indigo-100 text-indigo-700' };
    case 'DEPARTMENT':
      return { label: '부서', className: 'bg-emerald-100 text-emerald-700' };
    case 'DIRECT':
      return { label: '1:1', className: 'bg-sky-100 text-sky-700' };
    default:
      return { label: '그룹', className: 'bg-violet-100 text-violet-700' };
  }
}

/**
 * 우측 하단 원형 플로팅 멀티 채팅방 메신저 위젯
 * - 전사 라운지 / 부서방 / 1:1 DM / 그룹 채팅방 목록 및 DB 영구 저장
 * - 신규 채팅방 생성, 기존 방 멤버 초대, 방 삭제/나가기
 * - 이모지 피커 & 원클릭 업무 스티커 지원
 * - 창을 닫아도 STOMP 백그라운드 구독으로 전체 채팅방 미확인 배지 실시간 갱신
 */
export function FloatingMessengerWidget() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const myUserId = user?.userId ?? '';
  const myDisplayName = user?.userName || myUserId || '사용자';

  // 팝업 & 뷰 상태
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [connState, setConnState] = useState<ConnectionState>('connecting');
  const [bannerMsg, setBannerMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  // 방 목록 / 선택 방 / 메시지 / 미확인 카운트
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomSearch, setRoomSearch] = useState('');
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatRoomMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [unreadMap, setUnreadMap] = useState<Record<number, number>>({});

  // 입력 & 이모티콘/스티커 피커 상태
  const [inputText, setInputText] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<PickerTab>('emoji');
  const [emojiCategoryId, setEmojiCategoryId] = useState<string>(EMOJI_CATEGORIES[0].id);
  const [sending, setSending] = useState(false);
  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [pendingImagePreview, setPendingImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDragOverRoom, setIsDragOverRoom] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ParsedChatImage | null>(null);

  // 방 생성 / 멤버 초대 / 참여자 보기 / 삭제·나가기 확인 상태
  const [orgMembers, setOrgMembers] = useState<User[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [submittingRoom, setSubmittingRoom] = useState(false);

  const [showParticipants, setShowParticipants] = useState(false);
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteSelectedIds, setInviteSelectedIds] = useState<string[]>([]);
  const [inviting, setInviting] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [processingRoomAction, setProcessingRoomAction] = useState(false);

  // Refs
  const clientRef = useRef<Client | null>(null);
  const roomSubRef = useRef<StompSubscription | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const isOpenRef = useRef(isOpen);
  const viewModeRef = useRef(viewMode);
  const activeRoomIdRef = useRef(activeRoomId);

  isOpenRef.current = isOpen;
  viewModeRef.current = viewMode;
  activeRoomIdRef.current = activeRoomId;

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId],
  );

  const totalUnread = useMemo(
    () => Object.values(unreadMap).reduce((sum, cnt) => sum + cnt, 0),
    [unreadMap],
  );

  const loadRooms = useCallback(async (silent = false) => {
    if (!myUserId) return;
    if (!silent) setRoomsLoading(true);
    try {
      const list = await fetchChatRooms();
      setRooms(list);
    } catch (err) {
      if (!silent) {
        setBannerMsg({
          type: 'error',
          text: extractErrorMessage(err, '채팅방 목록을 불러오지 못했습니다.'),
        });
      }
    } finally {
      if (!silent) setRoomsLoading(false);
    }
  }, [myUserId]);

  const loadOrgMembers = useCallback(async () => {
    setMembersLoading(true);
    try {
      const list = await fetchMembers();
      setOrgMembers(list);
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '직원 목록을 불러오지 못했습니다.'),
      });
    } finally {
      setMembersLoading(false);
    }
  }, []);

  // 로그인 시 채팅방 목록 로드 + STOMP 개인 채널 연결
  useEffect(() => {
    if (!myUserId) {
      setRooms([]);
      setMessages([]);
      setUnreadMap({});
      setActiveRoomId(null);
      setViewMode('list');
      return;
    }

    void loadRooms();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const brokerURL = `${protocol}//${window.location.host}/ws/websocket`;

    setConnState('connecting');
    const stompClient = new Client({
      brokerURL,
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnState('connected');
        setBannerMsg((prev) => (prev?.type === 'error' ? null : prev));

        stompClient.subscribe(`/topic/user/${myUserId}/rooms`, (frame: IMessage) => {
          let evt: ChatRoomEvent;
          try {
            evt = JSON.parse(frame.body) as ChatRoomEvent;
          } catch {
            return;
          }

          if (evt.event === 'NEW_MESSAGE' && evt.message) {
            const incoming = evt.message;
            let roomFound = false;

            setRooms((prev) => {
              const updated = prev.map((room) => {
                if (room.id !== evt.roomId) return room;
                roomFound = true;
                return {
                  ...room,
                  lastMessage: incoming.content,
                  lastMessageType: incoming.type,
                  lastMessageTime: incoming.time,
                  lastMessageIso: incoming.createdAt,
                };
              });
              updated.sort((a, b) => (b.lastMessageIso || '').localeCompare(a.lastMessageIso || ''));
              return updated;
            });

            if (!roomFound) {
              void loadRooms(true);
            }

            const isCurrentlyViewing =
              isOpenRef.current &&
              viewModeRef.current === 'room' &&
              activeRoomIdRef.current === evt.roomId;

            if (!isCurrentlyViewing && incoming.senderId !== myUserId && incoming.type !== 'SYSTEM') {
              setUnreadMap((prev) => ({
                ...prev,
                [evt.roomId]: (prev[evt.roomId] ?? 0) + 1,
              }));
            }
          } else if (evt.event === 'ROOM_CREATED' || evt.event === 'ROOM_UPDATED') {
            void loadRooms(true);
          } else if (evt.event === 'ROOM_DELETED') {
            setRooms((prev) => prev.filter((r) => r.id !== evt.roomId));
            setUnreadMap((prev) => {
              const next = { ...prev };
              delete next[evt.roomId];
              return next;
            });
            if (activeRoomIdRef.current === evt.roomId) {
              setActiveRoomId(null);
              setMessages([]);
              setViewMode('list');
              setShowInvitePanel(false);
              setShowParticipants(false);
              setConfirmAction(null);
              setBannerMsg({ type: 'info', text: '채팅방이 삭제되었습니다.' });
            }
          }
        });
      },
      onStompError: () => {
        setConnState('error');
      },
      onWebSocketError: () => {
        setConnState('error');
      },
      onWebSocketClose: () => {
        setConnState('error');
      },
    });

    clientRef.current = stompClient;
    stompClient.activate();

    return () => {
      if (roomSubRef.current) {
        roomSubRef.current.unsubscribe();
        roomSubRef.current = null;
      }
      stompClient.deactivate();
      clientRef.current = null;
    };
  }, [myUserId, loadRooms]);

  // 현재 열려있는 채팅방 STOMP 실시간 구독
  useEffect(() => {
    if (roomSubRef.current) {
      roomSubRef.current.unsubscribe();
      roomSubRef.current = null;
    }

    if (viewMode !== 'room' || !activeRoomId || connState !== 'connected' || !clientRef.current?.connected) {
      return;
    }

    roomSubRef.current = clientRef.current.subscribe(`/topic/room/${activeRoomId}`, (frame: IMessage) => {
      let parsed: Partial<ChatRoomMessage> & { event?: string; roomId?: number };
      try {
        parsed = JSON.parse(frame.body);
      } catch {
        return;
      }

      if (parsed.event === 'ROOM_DELETED') {
        setActiveRoomId(null);
        setMessages([]);
        setViewMode('list');
        setBannerMsg({ type: 'info', text: '채팅방이 삭제되었습니다.' });
        void loadRooms(true);
        return;
      }

      if (typeof parsed.id === 'number' && typeof parsed.content === 'string') {
        const incoming = parsed as ChatRoomMessage;
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) {
            return prev;
          }
          return [...prev, incoming];
        });
        if (incoming.type === 'SYSTEM') {
          void loadRooms(true);
        }
      }
    });

    return () => {
      if (roomSubRef.current) {
        roomSubRef.current.unsubscribe();
        roomSubRef.current = null;
      }
    };
  }, [viewMode, activeRoomId, connState, loadRooms]);

  // 대화 화면 스크롤 하단 고정 + 미확인 카운트 초기화
  useEffect(() => {
    if (isOpen && viewMode === 'room' && activeRoomId) {
      setUnreadMap((prev) => {
        if (!prev[activeRoomId]) return prev;
        const next = { ...prev };
        delete next[activeRoomId];
        return next;
      });
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, viewMode, activeRoomId, messages]);

  // 배너 자동 사라짐 (info)
  useEffect(() => {
    if (bannerMsg?.type === 'info') {
      const timer = window.setTimeout(() => setBannerMsg(null), 3500);
      return () => window.clearTimeout(timer);
    }
  }, [bannerMsg]);

  // 선택한 이미지 미리보기 ObjectURL 생명주기 정리
  useEffect(() => {
    if (!pendingImageFile) {
      setPendingImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(pendingImageFile);
    setPendingImagePreview(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pendingImageFile]);

  // 라이트박스 ESC 키 닫기
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const clearPendingImage = () => {
    setPendingImageFile(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const selectPendingImage = (file: File | null) => {
    if (!file) return;
    const mime = (file.type || '').toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const validExt = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
    if ((!mime || !ALLOWED_CHAT_IMAGE_TYPES.has(mime)) && !validExt) {
      setBannerMsg({
        type: 'error',
        text: 'JPG, PNG, GIF, WEBP 형식의 이미지만 전송할 수 있습니다.',
      });
      return;
    }
    if (file.size > MAX_CHAT_IMAGE_BYTES) {
      setBannerMsg({
        type: 'error',
        text: '채팅 이미지는 최대 10MB까지 전송할 수 있습니다.',
      });
      return;
    }
    setBannerMsg(null);
    setPickerOpen(false);
    setPendingImageFile(file);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    selectPendingImage(file);
    e.target.value = '';
  };

  const handleInputPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          const namedFile =
            file.name && file.name !== 'image.png'
              ? file
              : new File([file], `clipboard_${Date.now()}.${ext}`, { type: file.type });
          selectPendingImage(namedFile);
          return;
        }
      }
    }
  };

  const handleRoomDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer?.types && Array.from(e.dataTransfer.types).includes('Files')) {
      e.preventDefault();
      setIsDragOverRoom(true);
    }
  };

  const handleRoomDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragOverRoom(false);
    }
  };

  const handleRoomDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverRoom(false);
    const file = e.dataTransfer?.files?.[0] ?? null;
    if (file) {
      selectPendingImage(file);
    }
  };

  const openRoom = async (roomId: number) => {
    setBannerMsg(null);
    setActiveRoomId(roomId);
    setViewMode('room');
    setPickerOpen(false);
    setShowParticipants(false);
    setShowInvitePanel(false);
    setConfirmAction(null);
    clearPendingImage();
    setUnreadMap((prev) => {
      if (!prev[roomId]) return prev;
      const next = { ...prev };
      delete next[roomId];
      return next;
    });

    setMessagesLoading(true);
    try {
      const list = await fetchRoomMessages(roomId);
      setMessages(list);
      window.setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'auto' });
        inputRef.current?.focus();
      }, 40);
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '대화 내용을 불러오지 못했습니다.'),
      });
      setViewMode('list');
      setActiveRoomId(null);
    } finally {
      setMessagesLoading(false);
    }
  };

  const openCreateView = () => {
    setBannerMsg(null);
    setNewRoomName('');
    setMemberSearch('');
    setSelectedMemberIds([]);
    setPickerOpen(false);
    setViewMode('create');
    void loadOrgMembers();
  };

  const toggleSelectMember = (userId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleCreateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedMemberIds.length === 0 || submittingRoom) return;

    setSubmittingRoom(true);
    setBannerMsg(null);
    try {
      const created = await createChatRoom({
        name: newRoomName,
        memberIds: selectedMemberIds,
      });
      await loadRooms(true);
      await openRoom(created.id);
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '채팅방 생성에 실패했습니다.'),
      });
    } finally {
      setSubmittingRoom(false);
    }
  };

  const sendPayload = async (content: string, type: ChatMessageType = 'CHAT') => {
    if (!activeRoomId) return;
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    // STOMP 연결 중이면 웹소켓으로 즉시 발행, 끊김 시 REST로 안전하게 폴백
    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/chat.room/${activeRoomId}`,
        body: JSON.stringify({ type, content: trimmed }),
      });
      return;
    }

    setSending(true);
    try {
      const saved = await sendRoomMessageRest(activeRoomId, trimmed, type);
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      void loadRooms(true);
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '메시지 전송에 실패했습니다.'),
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendText = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (pendingImageFile) {
      if (!activeRoomId || uploadingImage) return;
      setUploadingImage(true);
      setBannerMsg(null);
      try {
        const saved = await sendRoomImageMessage(activeRoomId, pendingImageFile, trimmed);
        setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
        clearPendingImage();
        setInputText('');
        setPickerOpen(false);
        void loadRooms(true);
      } catch (err) {
        setBannerMsg({
          type: 'error',
          text: extractErrorMessage(err, '이미지 전송에 실패했습니다.'),
        });
      } finally {
        setUploadingImage(false);
        inputRef.current?.focus();
      }
      return;
    }
    if (!trimmed) return;
    setInputText('');
    setPickerOpen(false);
    await sendPayload(trimmed, 'CHAT');
    inputRef.current?.focus();
  };

  const handleInsertEmoji = (emoji: string) => {
    const input = inputRef.current;
    if (!input) {
      setInputText((prev) => prev + emoji);
      return;
    }
    const start = input.selectionStart ?? inputText.length;
    const end = input.selectionEnd ?? inputText.length;
    const next = inputText.slice(0, start) + emoji + inputText.slice(end);
    setInputText(next);
    window.setTimeout(() => {
      input.focus();
      const pos = start + emoji.length;
      input.setSelectionRange(pos, pos);
    }, 0);
  };

  const handleSendSticker = async (sticker: WorkSticker) => {
    setPickerOpen(false);
    await sendPayload(encodeSticker(sticker), 'STICKER');
  };

  const openInviteDrawer = () => {
    setShowParticipants(false);
    setConfirmAction(null);
    setInviteSearch('');
    setInviteSelectedIds([]);
    setShowInvitePanel((prev) => {
      const next = !prev;
      if (next) {
        void loadOrgMembers();
      }
      return next;
    });
  };

  const handleInviteSubmit = async () => {
    if (!activeRoomId || inviteSelectedIds.length === 0 || inviting) return;
    setInviting(true);
    setBannerMsg(null);
    try {
      const updated = await inviteChatMembers(activeRoomId, inviteSelectedIds);
      setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setShowInvitePanel(false);
      setInviteSelectedIds([]);
      setBannerMsg({ type: 'info', text: '선택한 멤버를 초대했습니다.' });
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '멤버 초대에 실패했습니다.'),
      });
    } finally {
      setInviting(false);
    }
  };

  const handleConfirmRoomAction = async () => {
    if (!activeRoomId || !confirmAction || processingRoomAction) return;
    setProcessingRoomAction(true);
    setBannerMsg(null);
    try {
      if (confirmAction === 'delete') {
        await deleteChatRoom(activeRoomId);
        setBannerMsg({ type: 'info', text: '채팅방이 삭제되었습니다.' });
      } else {
        await leaveChatRoom(activeRoomId);
        setBannerMsg({ type: 'info', text: '채팅방에서 나갔습니다.' });
      }
      setRooms((prev) => prev.filter((r) => r.id !== activeRoomId));
      setActiveRoomId(null);
      setMessages([]);
      setConfirmAction(null);
      setShowParticipants(false);
      setShowInvitePanel(false);
      setViewMode('list');
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, '요청을 처리하지 못했습니다.'),
      });
    } finally {
      setProcessingRoomAction(false);
    }
  };

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        void loadRooms(true);
      } else {
        setPickerOpen(false);
      }
      return next;
    });
  };

  // 필터링된 방 목록
  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (room) =>
        room.name.toLowerCase().includes(q) ||
        room.members.some(
          (m) =>
            m.userName.toLowerCase().includes(q) ||
            (m.department || '').toLowerCase().includes(q),
        ),
    );
  }, [rooms, roomSearch]);

  // 새 방 만들기용 직원 후보 (본인 제외)
  const createCandidates = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return orgMembers
      .filter((m) => m.userId !== myUserId)
      .filter((m) => {
        if (!q) return true;
        return (
          (m.userName || '').toLowerCase().includes(q) ||
          m.userId.toLowerCase().includes(q) ||
          (m.department || '').toLowerCase().includes(q)
        );
      });
  }, [orgMembers, myUserId, memberSearch]);

  // 기존 방 초대용 직원 후보 (이미 참여 중인 멤버 제외)
  const inviteCandidates = useMemo(() => {
    const existingIds = new Set((activeRoom?.members ?? []).map((m) => m.userId));
    const q = inviteSearch.trim().toLowerCase();
    return orgMembers
      .filter((m) => !existingIds.has(m.userId))
      .filter((m) => {
        if (!q) return true;
        return (
          (m.userName || '').toLowerCase().includes(q) ||
          m.userId.toLowerCase().includes(q) ||
          (m.department || '').toLowerCase().includes(q)
        );
      });
  }, [orgMembers, activeRoom, inviteSearch]);

  const currentEmojiCategory = useMemo(
    () => EMOJI_CATEGORIES.find((c) => c.id === emojiCategoryId) ?? EMOJI_CATEGORIES[0],
    [emojiCategoryId],
  );

  // 미로그인 상태거나 전체 메신저 페이지(/chatting) 직접 진입 시 숨김
  if (!user || pathname === '/chatting') {
    return null;
  }

  const isCustomRoom =
    activeRoom != null && (activeRoom.roomType === 'DIRECT' || activeRoom.roomType === 'GROUP');

  const renderRoomAvatar = (room: ChatRoom) => {
    if (room.roomType === 'PUBLIC') {
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs">
          <Globe className="h-5 w-5" />
        </div>
      );
    }
    if (room.roomType === 'DEPARTMENT') {
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
          <Building2 className="h-5 w-5" />
        </div>
      );
    }
    if (room.roomType === 'DIRECT') {
      const partner = room.members.find((m) => m.userId !== myUserId) ?? room.members[0];
      return (
        <img
          src={getMemberAvatarUrl(partner)}
          alt={room.name}
          className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
          onError={(e) => {
            e.currentTarget.src = '/resources/profileimg/human.png';
          }}
        />
      );
    }
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-xs">
        <Users className="h-5 w-5" />
      </div>
    );
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* 플로팅 멀티 메신저 팝오버 창 */}
      {isOpen && (
        <section
          className={`mb-3.5 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20 transition-all duration-200 ${
            isExpanded
              ? 'h-[min(660px,calc(100vh-115px))] w-[min(480px,calc(100vw-32px))]'
              : 'h-[min(560px,calc(100vh-120px))] w-[min(390px,calc(100vw-32px))]'
          }`}
        >
          {/* 상단 헤더 */}
          <header className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2">
              {viewMode !== 'list' ? (
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('list');
                    setActiveRoomId(null);
                    setPickerOpen(false);
                    setShowParticipants(false);
                    setShowInvitePanel(false);
                    setConfirmAction(null);
                    setBannerMsg(null);
                    clearPendingImage();
                    void loadRooms(true);
                  }}
                  title="채팅방 목록으로"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 transition-colors hover:bg-white/25"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                  <MessageCircle className="h-4.5 w-4.5" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-sm font-extrabold tracking-tight">
                    {viewMode === 'list' && '감자 메신저'}
                    {viewMode === 'create' && '새 채팅방 만들기'}
                    {viewMode === 'room' && (activeRoom?.name ?? '채팅방')}
                  </h2>
                  {viewMode === 'room' && activeRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowInvitePanel(false);
                        setConfirmAction(null);
                        setShowParticipants((prev) => !prev);
                      }}
                      title="참여자 목록 보기"
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-white/30"
                    >
                      <Users className="h-2.5 w-2.5" />
                      {activeRoom.memberCount}
                    </button>
                  )}
                </div>

                <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-indigo-100">
                  {connState === 'connected' ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                      <span className="truncate">
                        {viewMode === 'list'
                          ? `${myDisplayName} · 채팅방 ${rooms.length}개`
                          : viewMode === 'create'
                            ? '동료를 선택해 1:1 또는 그룹 대화 시작'
                            : '실시간 동기화 중'}
                      </span>
                    </>
                  ) : connState === 'connecting' ? (
                    <>
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
                      <span>서버 연결 중...</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3 text-rose-200" />
                      <span>재연결 대기 중 (전송은 REST로 지원)</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 우측 액션 버튼 */}
            <div className="flex shrink-0 items-center gap-0.5">
              {viewMode === 'list' && (
                <button
                  type="button"
                  onClick={openCreateView}
                  title="새 채팅방 만들기"
                  className="mr-0.5 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>새 방</span>
                </button>
              )}

              {viewMode === 'room' && isCustomRoom && (
                <>
                  <button
                    type="button"
                    onClick={openInviteDrawer}
                    title="멤버 초대"
                    className={`rounded-lg p-1.5 transition-colors ${
                      showInvitePanel
                        ? 'bg-white text-indigo-600'
                        : 'text-indigo-100 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-4 w-4" />
                  </button>
                  {activeRoom.canDelete ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowInvitePanel(false);
                        setShowParticipants(false);
                        setConfirmAction((prev) => (prev === 'delete' ? null : 'delete'));
                      }}
                      title="채팅방 삭제"
                      className={`rounded-lg p-1.5 transition-colors ${
                        confirmAction === 'delete'
                          ? 'bg-rose-500 text-white'
                          : 'text-indigo-100 hover:bg-rose-500/80 hover:text-white'
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowInvitePanel(false);
                        setShowParticipants(false);
                        setConfirmAction((prev) => (prev === 'leave' ? null : 'leave'));
                      }}
                      title="채팅방 나가기"
                      className={`rounded-lg p-1.5 transition-colors ${
                        confirmAction === 'leave'
                          ? 'bg-rose-500 text-white'
                          : 'text-indigo-100 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? '기본 크기로' : '창 넓히기'}
                className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white"
              >
                {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setPickerOpen(false);
                }}
                title="최소화 (백그라운드 알림 유지)"
                className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* 알림/에러 배너 */}
          {bannerMsg && (
            <div
              className={`flex shrink-0 items-center justify-between gap-2 border-b px-3.5 py-2 text-[11px] font-semibold ${
                bannerMsg.type === 'error'
                  ? 'border-rose-100 bg-rose-50 text-rose-700'
                  : 'border-indigo-100 bg-indigo-50 text-indigo-700'
              }`}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                {bannerMsg.type === 'error' ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{bannerMsg.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerMsg(null)}
                className="shrink-0 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* ==================== VIEW 1: 채팅방 목록 ==================== */}
          {viewMode === 'list' && (
            <div className="flex flex-1 flex-col overflow-hidden bg-[#f6f8fb]">
              {/* 검색 바 */}
              <div className="shrink-0 border-b border-slate-200/80 bg-white px-3.5 py-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={roomSearch}
                    onChange={(e) => setRoomSearch(e.target.value)}
                    placeholder="채팅방 이름 또는 참여 멤버 검색..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              {/* 방 리스트 */}
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {roomsLoading && rooms.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    채팅방 목록을 불러오는 중...
                  </div>
                ) : filteredRooms.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                      <MessageCircle className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-xs font-bold text-slate-700">
                      {roomSearch ? '검색된 채팅방이 없습니다.' : '참여 중인 채팅방이 없습니다.'}
                    </p>
                    <button
                      type="button"
                      onClick={openCreateView}
                      className="mt-3 inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      새 채팅방 만들기
                    </button>
                  </div>
                ) : (
                  filteredRooms.map((room) => {
                    const badge = getRoomTypeBadge(room.roomType);
                    const unread = unreadMap[room.id] ?? 0;
                    const preview = formatLastMessagePreview(room.lastMessage, room.lastMessageType);

                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => void openRoom(room.id)}
                        className="flex w-full items-center gap-3 bg-white px-3.5 py-3 text-left transition-colors hover:bg-indigo-50/50"
                      >
                        {renderRoomAvatar(room)}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-[13px] font-bold text-slate-800">
                                {room.name}
                              </span>
                              <span
                                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              <span className="shrink-0 text-[10.5px] font-semibold text-slate-400">
                                {room.memberCount}
                              </span>
                            </div>
                            {room.lastMessageTime && (
                              <span className="shrink-0 text-[10px] text-slate-400">
                                {room.lastMessageTime}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-slate-500">{preview}</p>
                            {unread > 0 && (
                              <span className="flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                                {unread > 99 ? '99+' : unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ==================== VIEW 2: 새 채팅방 만들기 ==================== */}
          {viewMode === 'create' && (
            <form
              onSubmit={handleCreateRoom}
              className="flex flex-1 flex-col overflow-hidden bg-[#f6f8fb]"
            >
              <div className="shrink-0 space-y-2.5 border-b border-slate-200/80 bg-white px-3.5 py-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-600">
                      채팅방 이름 <span className="font-normal text-slate-400">(선택)</span>
                    </label>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                      {selectedMemberIds.length === 1 && !newRoomName.trim()
                        ? '1:1 대화방'
                        : selectedMemberIds.length > 0
                          ? `그룹방 (${selectedMemberIds.length + 1}명)`
                          : '멤버를 선택하세요'}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    maxLength={100}
                    placeholder="비워두면 1명 선택 시 1:1 대화, 2명 이상은 자동 이름"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                {/* 선택된 멤버 칩 */}
                {selectedMemberIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMemberIds.map((uid) => {
                      const mem = orgMembers.find((m) => m.userId === uid);
                      return (
                        <span
                          key={uid}
                          className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700"
                        >
                          {mem?.userName || uid}
                          <button
                            type="button"
                            onClick={() => toggleSelectMember(uid)}
                            className="hover:text-indigo-950"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="대화할 동료 이름·부서 검색..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* 멤버 선택 목록 */}
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto bg-white">
                {membersLoading ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    직원 목록을 불러오는 중...
                  </div>
                ) : createCandidates.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    선택 가능한 직원이 없습니다.
                  </div>
                ) : (
                  createCandidates.map((member) => {
                    const checked = selectedMemberIds.includes(member.userId);
                    return (
                      <button
                        key={member.userId}
                        type="button"
                        onClick={() => toggleSelectMember(member.userId)}
                        className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                          checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <img
                          src={getMemberAvatarUrl(member)}
                          alt={member.userName}
                          className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/resources/profileimg/human.png';
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {member.userName}{' '}
                            <span className="font-medium text-slate-400">({member.userId})</span>
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {member.department || '미지정'} · {member.position || '사원'}
                          </p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="shrink-0 border-t border-slate-200 bg-white px-3.5 py-3">
                <button
                  type="submit"
                  disabled={selectedMemberIds.length === 0 || submittingRoom}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  {submittingRoom
                    ? '채팅방 생성 중...'
                    : selectedMemberIds.length === 1 && !newRoomName.trim()
                      ? '1:1 대화 시작하기'
                      : `채팅방 만들기 (${selectedMemberIds.length}명 초대)`}
                </button>
              </div>
            </form>
          )}

          {/* ==================== VIEW 3: 채팅방 대화 ==================== */}
          {viewMode === 'room' && (
            <div
              onDragOver={handleRoomDragOver}
              onDragLeave={handleRoomDragLeave}
              onDrop={handleRoomDrop}
              className="relative flex flex-1 flex-col overflow-hidden bg-[#f6f8fb]"
            >
              {/* 이미지 드래그 앤 드롭 오버레이 */}
              {isDragOverRoom && (
                <div className="pointer-events-none absolute inset-2 z-30 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/90 text-indigo-700 backdrop-blur-[2px] dark:bg-slate-900/90 dark:text-indigo-300">
                  <ImagePlus className="h-9 w-9" />
                  <p className="mt-2 text-xs font-extrabold">여기에 이미지를 놓아 첨부하세요</p>
                  <p className="mt-0.5 text-[10.5px] opacity-75">JPG · PNG · GIF · WEBP (최대 10MB)</p>
                </div>
              )}
              {/* 삭제/나가기 확인 바 */}
              {confirmAction && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <p className="text-[11px] font-bold text-rose-800">
                    {confirmAction === 'delete'
                      ? '이 채팅방과 모든 대화를 삭제할까요?'
                      : '이 채팅방에서 나가시겠습니까?'}
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={processingRoomAction}
                      onClick={() => void handleConfirmRoomAction()}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {processingRoomAction
                        ? '처리 중...'
                        : confirmAction === 'delete'
                          ? '삭제'
                          : '나가기'}
                    </button>
                    <button
                      type="button"
                      disabled={processingRoomAction}
                      onClick={() => setConfirmAction(null)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}

              {/* 참여자 목록 드로어 */}
              {showParticipants && activeRoom && (
                <div className="max-h-48 shrink-0 overflow-y-auto border-b border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-slate-700">
                      참여 멤버 ({activeRoom.memberCount}명)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowParticipants(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeRoom.members.map((m) => (
                      <div key={m.userId} className="flex items-center gap-2">
                        <img
                          src={getMemberAvatarUrl(m)}
                          alt={m.userName}
                          className="h-6 w-6 rounded-full border border-slate-200 object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/resources/profileimg/human.png';
                          }}
                        />
                        <span className="text-xs font-bold text-slate-700">{m.userName}</span>
                        <span className="text-[10.5px] text-slate-400">
                          {m.department} {m.position}
                        </span>
                        {activeRoom.creatorId === m.userId && (
                          <span className="ml-auto rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-600">
                            방장
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 기존 방 멤버 초대 패널 */}
              {showInvitePanel && isCustomRoom && (
                <div className="shrink-0 border-b border-indigo-100 bg-white px-3.5 py-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs font-extrabold text-indigo-700">
                      <UserPlus className="h-3.5 w-3.5" />
                      채팅방에 멤버 초대
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowInvitePanel(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={inviteSearch}
                      onChange={(e) => setInviteSearch(e.target.value)}
                      placeholder="초대할 동료 검색..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
                    {membersLoading ? (
                      <div className="py-4 text-center text-[11px] text-slate-400">
                        불러오는 중...
                      </div>
                    ) : inviteCandidates.length === 0 ? (
                      <div className="py-4 text-center text-[11px] text-slate-400">
                        초대 가능한 남은 직원이 없습니다.
                      </div>
                    ) : (
                      inviteCandidates.map((m) => {
                        const checked = inviteSelectedIds.includes(m.userId);
                        return (
                          <button
                            key={m.userId}
                            type="button"
                            onClick={() =>
                              setInviteSelectedIds((prev) =>
                                prev.includes(m.userId)
                                  ? prev.filter((id) => id !== m.userId)
                                  : [...prev, m.userId],
                              )
                            }
                            className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-xs ${
                              checked ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                            }`}
                          >
                            <img
                              src={getMemberAvatarUrl(m)}
                              alt={m.userName}
                              className="h-7 w-7 rounded-full border border-slate-200 object-cover"
                              onError={(e) => {
                                e.currentTarget.src = '/resources/profileimg/human.png';
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-slate-800">{m.userName}</p>
                              <p className="truncate text-[10px] text-slate-400">
                                {m.department} · {m.position}
                              </p>
                            </div>
                            <span
                              className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={inviteSelectedIds.length === 0 || inviting}
                    onClick={() => void handleInviteSubmit()}
                    className="mt-2.5 w-full rounded-lg bg-indigo-600 py-1.5 text-xs font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {inviting
                      ? '초대하는 중...'
                      : `선택한 ${inviteSelectedIds.length}명 초대하기`}
                  </button>
                </div>
              )}

              {/* 메시지 리스트 */}
              <div
                onClick={() => pickerOpen && setPickerOpen(false)}
                className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5"
              >
                {messagesLoading ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    대화 내역을 불러오는 중...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                    <span className="text-2xl">💬</span>
                    <p className="mt-2 font-medium">첫 메시지나 업무 스티커를 보내 보세요!</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.type === 'SYSTEM') {
                      return (
                        <div key={msg.id} className="flex justify-center py-0.5">
                          <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10.5px] font-semibold text-slate-600">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    const isMine = msg.senderId === myUserId;
                    const sticker =
                      msg.type === 'STICKER' || msg.content.startsWith('STICKER:')
                        ? parseSticker(msg.content)
                        : null;
                    const chatImage =
                      !sticker && (msg.type === 'IMAGE' || msg.content.startsWith('IMAGE:'))
                        ? parseChatImage(msg.content)
                        : null;

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMine && (
                          <img
                            src={getMemberAvatarUrl({ userId: msg.senderId })}
                            alt={msg.senderName}
                            className="h-7 w-7 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/resources/profileimg/human.png';
                            }}
                          />
                        )}

                        <div
                          className={`flex max-w-[78%] flex-col ${
                            isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          {!isMine && (
                            <span className="mb-0.5 ml-1 text-[10.5px] font-bold text-slate-500">
                              {msg.senderName}
                            </span>
                          )}

                          <div className="flex items-end gap-1.5">
                            {isMine && (
                              <span className="shrink-0 text-[9.5px] text-slate-400">
                                {msg.time}
                              </span>
                            )}

                            {sticker ? (
                              <div
                                className={`flex min-w-[132px] flex-col items-center rounded-2xl border bg-gradient-to-br px-4 py-3 text-center shadow-xs ${sticker.bgClass} ${sticker.borderClass}`}
                              >
                                <span className="text-4xl leading-none drop-shadow-xs">
                                  {sticker.emoji}
                                </span>
                                <span
                                  className={`mt-2 text-xs font-extrabold tracking-tight ${sticker.textClass}`}
                                >
                                  {sticker.label}
                                </span>
                                <span className="mt-0.5 text-[9px] font-bold tracking-wider text-slate-400">
                                  {sticker.subtext}
                                </span>
                              </div>
                            ) : chatImage ? (
                              <div
                                className={`overflow-hidden rounded-2xl border shadow-xs ${
                                  isMine
                                    ? 'rounded-br-sm border-indigo-500/40 bg-indigo-600 text-white'
                                    : 'rounded-bl-sm border-slate-200/90 bg-white text-slate-800'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(chatImage)}
                                  className="group relative block max-w-[230px] overflow-hidden bg-slate-100 text-left focus:outline-none"
                                  title="클릭하여 원본 크게 보기"
                                >
                                  <img
                                    src={chatImage.url}
                                    alt={chatImage.caption || chatImage.fileName}
                                    loading="lazy"
                                    onLoad={() =>
                                      bottomRef.current?.scrollIntoView({ behavior: 'auto' })
                                    }
                                    className="max-h-56 w-full min-w-[140px] object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                  />
                                  <span className="pointer-events-none absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/60 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                    <ZoomIn className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                                {(chatImage.caption || chatImage.fileName) && (
                                  <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                                    <p
                                      className={`min-w-0 flex-1 whitespace-pre-wrap break-words text-[12px] leading-snug ${
                                        chatImage.caption
                                          ? isMine
                                            ? 'font-medium text-white'
                                            : 'font-medium text-slate-800'
                                          : isMine
                                            ? 'truncate text-[10.5px] text-indigo-100'
                                            : 'truncate text-[10.5px] text-slate-400'
                                      }`}
                                    >
                                      {chatImage.caption || chatImage.fileName}
                                    </p>
                                    <a
                                      href={chatImage.downloadUrl}
                                      download={chatImage.fileName}
                                      onClick={(e) => e.stopPropagation()}
                                      title="원본 이미지 다운로드"
                                      className={`shrink-0 rounded-md p-1 transition-colors ${
                                        isMine
                                          ? 'text-indigo-100 hover:bg-white/15 hover:text-white'
                                          : 'text-slate-400 hover:bg-slate-100 hover:text-indigo-600'
                                      }`}
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div
                                className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-2xs ${
                                  isMine
                                    ? 'rounded-br-sm bg-indigo-600 text-white'
                                    : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-800'
                                }`}
                              >
                                {msg.content}
                              </div>
                            )}

                            {!isMine && (
                              <span className="shrink-0 text-[9.5px] text-slate-400">
                                {msg.time}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* 이모지 & 업무 스티커 팝오버 */}
              {pickerOpen && (
                <div className="shrink-0 border-t border-slate-200 bg-white px-3 pb-3 pt-2 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)]">
                  {/* 탭 스위처 */}
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => setPickerTab('emoji')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          pickerTab === 'emoji'
                            ? 'bg-white text-indigo-600 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        😊 이모지
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerTab('sticker')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          pickerTab === 'sticker'
                            ? 'bg-white text-indigo-600 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        ✨ 업무 스티커
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(false)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {pickerTab === 'emoji' ? (
                    <div>
                      <div className="mb-2 flex items-center gap-1">
                        {EMOJI_CATEGORIES.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setEmojiCategoryId(cat.id)}
                            className={`rounded-lg px-2 py-1 text-[10.5px] font-bold transition-colors ${
                              cat.id === currentEmojiCategory.id
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'text-slate-500 hover:bg-slate-100'
                            }`}
                          >
                            {cat.icon} {cat.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-8 gap-1">
                        {currentEmojiCategory.emojis.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleInsertEmoji(emoji)}
                            className="flex h-8 items-center justify-center rounded-lg text-lg transition-transform hover:scale-115 hover:bg-indigo-50 active:scale-95"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-0.5">
                      {WORK_STICKERS.map((sticker) => (
                        <button
                          key={sticker.id}
                          type="button"
                          onClick={() => void handleSendSticker(sticker)}
                          className={`flex items-center gap-2.5 rounded-xl border bg-gradient-to-br px-3 py-2 text-left transition-all hover:scale-[1.02] hover:shadow-xs active:scale-[0.98] ${sticker.bgClass} ${sticker.borderClass}`}
                        >
                          <span className="text-2xl leading-none">{sticker.emoji}</span>
                          <div className="min-w-0">
                            <p className={`truncate text-xs font-extrabold ${sticker.textClass}`}>
                              {sticker.label}
                            </p>
                            <p className="text-[9px] font-bold tracking-wider text-slate-400">
                              {sticker.subtext}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 선택한 이미지 미리보기 바 */}
              {pendingImageFile && pendingImagePreview && (
                <div className="flex shrink-0 items-center gap-2.5 border-t border-indigo-100 bg-indigo-50/60 px-3 py-2">
                  <img
                    src={pendingImagePreview}
                    alt={pendingImageFile.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-indigo-200 bg-white object-cover shadow-2xs"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-800">
                      {pendingImageFile.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      {formatByteSize(pendingImageFile.size)} · 설명을 입력하거나 바로 전송하세요
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={clearPendingImage}
                    title="첨부 취소"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* 메시지 입력 바 */}
              <form
                onSubmit={(e) => void handleSendText(e)}
                className="flex shrink-0 items-center gap-1.5 border-t border-slate-100 bg-white px-3 py-2.5"
              >
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                  title="이미지 첨부 (드래그·붙여넣기 가능)"
                  aria-label="이미지 첨부"
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
                    pendingImageFile
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600'
                  }`}
                >
                  <ImagePlus className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen((prev) => !prev)}
                  title="이모지 · 업무 스티커"
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    pickerOpen
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600'
                  }`}
                >
                  <Smile className="h-5 w-5" />
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onPaste={handleInputPaste}
                  maxLength={pendingImageFile ? 300 : 1000}
                  placeholder={
                    pendingImageFile
                      ? '이미지 설명 입력 (선택사항)...'
                      : activeRoom
                        ? `${activeRoom.name}에 메시지 입력...`
                        : '메시지 입력...'
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="submit"
                  disabled={(!inputText.trim() && !pendingImageFile) || sending || uploadingImage}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={pendingImageFile ? '이미지 전송' : '메시지 전송'}
                >
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </div>
          )}
        </section>
      )}

      {/* 우측 하단 원형 플로팅 메신저 버튼 */}
      <div className="group relative flex items-center">
        {!isOpen && (
          <span className="pointer-events-none mr-3 hidden whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 opacity-0 shadow-md transition-all duration-150 group-hover:opacity-100 sm:inline-block">
            감자 메신저 · 채팅방 {rooms.length}개
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleOpen}
          aria-label={isOpen ? '메신저 닫기' : '감자 메신저 열기'}
          className={`relative flex h-14 w-14 items-center justify-center rounded-full shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 ${
            isOpen
              ? 'bg-slate-800 text-white shadow-slate-900/25 hover:bg-slate-900'
              : 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-500/35 hover:brightness-110'
          }`}
        >
          {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}

          {/* 실시간 연결 중 초록 상태 점 */}
          {!isOpen && connState === 'connected' && (
            <span
              className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400"
              title="실시간 연결됨"
            />
          )}

          {/* 전체 미확인 메시지 배지 */}
          {!isOpen && totalUnread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-extrabold text-white shadow-sm">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </button>
      </div>

      {/* 채팅 이미지 원본 크게 보기 라이트박스 */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] max-w-[90vw] flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3 text-white">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{lightboxImage.fileName}</p>
                {lightboxImage.caption && (
                  <p className="truncate text-xs text-slate-300">{lightboxImage.caption}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={lightboxImage.downloadUrl}
                  download={lightboxImage.fileName}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-indigo-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  다운로드
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                  aria-label="닫기"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-950/60 p-4">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.caption || lightboxImage.fileName}
                className="max-h-[76vh] max-w-[84vw] rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
