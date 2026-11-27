import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Client, type IMessage } from '@stomp/stompjs';
import {
  Bell,
  CalendarCheck2,
  CalendarDays,
  CheckCheck,
  FileCheck2,
  FolderKanban,
  Megaphone,
  MessageSquare,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearAllNotifications,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/api/notification';
import { useAuth } from '@/context/AuthContext';
import type { NotificationItem } from '@/types/notification';

type FilterTab = 'all' | 'unread';

function getNotificationMeta(type: string) {
  switch (type) {
    case 'NOTICE':
      return {
        label: '공지',
        icon: Megaphone,
        iconBg: 'bg-indigo-100 text-indigo-600',
        pill: 'bg-indigo-50 text-indigo-600',
      };
    case 'REPLY':
      return {
        label: '댓글',
        icon: MessageSquare,
        iconBg: 'bg-sky-100 text-sky-600',
        pill: 'bg-sky-50 text-sky-600',
      };
    case 'HOLIDAY':
      return {
        label: '휴가',
        icon: CalendarCheck2,
        iconBg: 'bg-amber-100 text-amber-600',
        pill: 'bg-amber-50 text-amber-700',
      };
    case 'PROJECT':
      return {
        label: '프로젝트',
        icon: FolderKanban,
        iconBg: 'bg-violet-100 text-violet-600',
        pill: 'bg-violet-50 text-violet-600',
      };
    case 'CALENDAR':
      return {
        label: '캘린더',
        icon: CalendarDays,
        iconBg: 'bg-teal-100 text-teal-600',
        pill: 'bg-teal-50 text-teal-700',
      };
    case 'APPROVAL':
      return {
        label: '전자결재',
        icon: FileCheck2,
        iconBg: 'bg-rose-100 text-rose-600',
        pill: 'bg-rose-50 text-rose-700',
      };
    default:
      return {
        label: '시스템',
        icon: Sparkles,
        iconBg: 'bg-emerald-100 text-emerald-600',
        pill: 'bg-emerald-50 text-emerald-600',
      };
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const myUserId = user?.userId ?? '';

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const loadNotifications = useCallback(async (silent = false) => {
    if (!myUserId) return;
    if (!silent) setLoading(true);
    try {
      const data = await fetchNotifications();
      setItems(data.items ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // 세션 만료 또는 일시적 네트워크 오류는 조용히 무시
    } finally {
      if (!silent) setLoading(false);
    }
  }, [myUserId]);

  const showLiveToast = useCallback((item: NotificationItem) => {
    setLiveToast(item);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setLiveToast(null);
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  // 초기 조회 및 STOMP 실시간 알림 구독
  useEffect(() => {
    if (!myUserId) {
      setItems([]);
      setUnreadCount(0);
      setLiveToast(null);
      return;
    }

    void loadNotifications();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const brokerURL = `${protocol}//${window.location.host}/ws/websocket`;

    const stompClient = new Client({
      brokerURL,
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        stompClient.subscribe(`/topic/user/${myUserId}/notifications`, (frame: IMessage) => {
          let incoming: NotificationItem;
          try {
            incoming = JSON.parse(frame.body) as NotificationItem;
          } catch {
            return;
          }
          if (!incoming?.id) return;

          setItems((prev) => {
            const exists = prev.some((n) => n.id === incoming.id);
            if (exists) {
              return prev.map((n) => (n.id === incoming.id ? incoming : n));
            }
            if (!incoming.read) {
              setUnreadCount((count) => count + 1);
            }
            return [incoming, ...prev].slice(0, 40);
          });

          showLiveToast(incoming);
        });
      },
    });

    stompClient.activate();

    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      void stompClient.deactivate();
    };
  }, [myUserId, loadNotifications, showLiveToast]);

  // 드롭다운 외부 클릭 닫기
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        void loadNotifications(true);
      }
      return next;
    });
  };

  const handleClickItem = async (item: NotificationItem) => {
    if (!item.read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await markNotificationRead(item.id);
      } catch {
        void loadNotifications(true);
      }
    }
    setOpen(false);
    setLiveToast((prev) => (prev?.id === item.id ? null : prev));
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      void loadNotifications(true);
    }
  };

  const handleDeleteOne = async (e: React.MouseEvent, item: NotificationItem) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((n) => n.id !== item.id));
    if (!item.read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    try {
      await deleteNotification(item.id);
    } catch {
      void loadNotifications(true);
    }
  };

  const handleClearAll = async () => {
    if (items.length === 0) return;
    setItems([]);
    setUnreadCount(0);
    try {
      await clearAllNotifications();
    } catch {
      void loadNotifications(true);
    }
  };

  const visibleItems = useMemo(() => {
    if (filter === 'unread') {
      return items.filter((item) => !item.read);
    }
    return items;
  }, [items, filter]);

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <>
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={handleToggleOpen}
          aria-label="알림 센터 열기"
          className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
            open
              ? 'border-indigo-300 bg-indigo-50 text-indigo-600'
              : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-600'
          }`}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <>
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white">
                {badgeText}
              </span>
            </>
          )}
        </button>

        {open && (
          <div className="absolute right-0 mt-2.5 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl ring-1 ring-slate-900/5">
            {/* 헤더 */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-800">알림 센터</h3>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-600">
                    {unreadCount}건 미확인
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    title="모두 읽음 처리"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>모두 읽음</span>
                  </button>
                )}
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearAll()}
                    title="알림 전체 비우기"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>비우기</span>
                  </button>
                )}
              </div>
            </div>

            {/* 필터 탭 */}
            <div className="flex items-center gap-1 border-b border-slate-100 px-3 py-2">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                전체 ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === 'unread'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                미확인 ({unreadCount})
              </button>
            </div>

            {/* 알림 리스트 */}
            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100">
              {loading && items.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-xs text-slate-400">
                  알림을 불러오는 중...
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    {filter === 'unread' ? '미확인 알림이 없습니다' : '도착한 알림이 없습니다'}
                  </p>
                  <p className="text-xs text-slate-400">
                    공지, 댓글, 휴가 결재, 프로젝트 소식이 실시간으로 도착합니다.
                  </p>
                </div>
              ) : (
                visibleItems.map((item) => {
                  const meta = getNotificationMeta(item.type);
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => void handleClickItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void handleClickItem(item);
                        }
                      }}
                      className={`group relative flex cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors ${
                        item.read
                          ? 'bg-white hover:bg-slate-50'
                          : 'bg-indigo-50/45 hover:bg-indigo-50/80'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1 pr-5">
                        <div className="mb-0.5 flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${meta.pill}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-slate-400">{item.timeLabel}</span>
                          {!item.read && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-indigo-500"
                              aria-label="미확인"
                            />
                          )}
                        </div>
                        <p
                          className={`truncate text-xs ${
                            item.read
                              ? 'font-medium text-slate-600'
                              : 'font-bold text-slate-900'
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.message && (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                            {item.message}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => void handleDeleteOne(e, item)}
                        aria-label="알림 삭제"
                        className="absolute right-2.5 top-2.5 rounded-md p-1 text-slate-300 opacity-0 transition-all hover:bg-slate-200/70 hover:text-slate-600 group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 실시간 푸시 토스트 배너 */}
      {liveToast && (
        <div className="fixed right-6 top-20 z-50 w-[340px] max-w-[calc(100vw-2rem)] animate-[fadeIn_0.2s_ease-out]">
          {(() => {
            const meta = getNotificationMeta(liveToast.type);
            const Icon = meta.icon;
            return (
              <div
                role="button"
                tabIndex={0}
                onClick={() => void handleClickItem(liveToast)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void handleClickItem(liveToast);
                  }
                }}
                className="flex cursor-pointer items-start gap-3 rounded-2xl border border-indigo-200/80 bg-white/95 p-3.5 shadow-xl backdrop-blur-md transition-transform hover:-translate-y-0.5"
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${meta.pill}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-medium text-indigo-500">새 알림</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
                    {liveToast.title}
                  </p>
                  {liveToast.message && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {liveToast.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLiveToast(null);
                  }}
                  aria-label="토스트 닫기"
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </>
  );
}
