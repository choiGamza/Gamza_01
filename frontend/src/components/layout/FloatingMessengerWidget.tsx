import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Client, type IMessage } from '@stomp/stompjs';
import {
  AlertTriangle,
  LogIn,
  LogOut,
  Maximize2,
  MessageCircle,
  Minimize2,
  Send,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getMemberAvatarUrl } from '@/api/organization';
import { useAuth } from '@/context/AuthContext';

interface IncomingChatMessage {
  type?: 'CHAT' | 'JOIN' | 'LEAVE';
  content?: string;
  sender?: string;
}

interface ChatItem {
  id: string;
  type: 'CHAT' | 'JOIN' | 'LEAVE';
  sender: string;
  content: string;
  time: string;
}

type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

function formatNowTime(): string {
  return new Date().toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * 우측 하단 원형 플로팅 메신저 위젯
 * - 팝업을 닫아도 STOMP 연결을 유지해 다른 메뉴 작업 중에도 미확인 메시지 배지를 표시합니다.
 */
export function FloatingMessengerWidget() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const department = (user?.department || '공통').replace(/\//g, '').trim() || '공통';
  const myDisplayName = user?.userName || user?.userId || '사용자';

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [connState, setConnState] = useState<ConnectionState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputText, setInputText] = useState('');
  const [hasExplicitlyLeft, setHasExplicitlyLeft] = useState(false);

  const clientRef = useRef<Client | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isOpenRef = useRef(isOpen);

  isOpenRef.current = isOpen;

  // 팝업이 열려 있을 때 새 메시지가 오면 자동 스크롤 + 미확인 카운트 초기화
  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (connState === 'connected') {
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    }
  }, [isOpen, messages, connState]);

  // 로그아웃/언마운트 시 STOMP 연결 해제
  useEffect(() => {
    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
        clientRef.current = null;
      }
    };
  }, []);

  const appendMessage = (payload: IMessage, eventsOnly: boolean) => {
    let parsed: IncomingChatMessage;
    try {
      parsed = JSON.parse(payload.body) as IncomingChatMessage;
    } catch {
      return;
    }

    const type = parsed.type ?? 'CHAT';
    if (eventsOnly && type !== 'JOIN' && type !== 'LEAVE') {
      return;
    }

    const sender = parsed.sender || '알 수 없음';
    const content =
      type === 'JOIN'
        ? `${sender}님이 입장했습니다.`
        : type === 'LEAVE'
          ? `${sender}님이 나갔습니다.`
          : parsed.content || '';

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type,
        sender,
        content,
        time: formatNowTime(),
      },
    ]);

    // 창이 닫혀 있을 때 다른 사람이 보낸 일반 메시지가 오면 미확인 배지 증가
    const isMine = sender === myDisplayName || sender === user?.userId;
    if (!isOpenRef.current && type === 'CHAT' && !isMine) {
      setUnreadCount((prev) => prev + 1);
    }
  };

  const connectRoom = () => {
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }

    setHasExplicitlyLeft(false);
    setErrorMsg(null);
    setConnState('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const brokerURL = `${protocol}//${window.location.host}/ws/websocket`;

    const stompClient = new Client({
      brokerURL,
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnState('connected');
        setErrorMsg(null);

        stompClient.subscribe(`/topic/public/${department}`, (msg) => {
          appendMessage(msg, false);
        });

        stompClient.subscribe('/topic/public', (msg) => {
          appendMessage(msg, true);
        });

        stompClient.publish({
          destination: '/app/chat.addUser',
          body: JSON.stringify({
            sender: myDisplayName,
            type: 'JOIN',
          }),
        });

        window.setTimeout(() => inputRef.current?.focus(), 60);
      },
      onStompError: (frame) => {
        setConnState('error');
        setErrorMsg(frame.headers.message || '채팅 브로커 오류가 발생했습니다.');
      },
      onWebSocketError: () => {
        setConnState('error');
        setErrorMsg('웹소켓 서버에 연결할 수 없습니다. Spring Boot(8080) 상태를 확인해 주세요.');
      },
      onWebSocketClose: () => {
        setConnState((prev) => (prev === 'idle' ? 'idle' : 'error'));
      },
    });

    clientRef.current = stompClient;
    stompClient.activate();
  };

  const handleLeaveRoom = () => {
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setHasExplicitlyLeft(true);
    setConnState('idle');
    setErrorMsg(null);
    setMessages([]);
    setUnreadCount(0);
  };

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const nextOpen = !prev;
      if (nextOpen) {
        setUnreadCount(0);
        // 처음 열 때 아직 연결 전이고 직접 나간 상태가 아니면 자동 입장
        if (connState === 'idle' && !hasExplicitlyLeft) {
          connectRoom();
        }
      }
      return nextOpen;
    });
  };

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (!clientRef.current || !clientRef.current.connected) {
      setErrorMsg('채팅 서버에 연결되어 있지 않습니다.');
      return;
    }

    clientRef.current.publish({
      destination: `/app/chat.sendMessage/${department}`,
      body: JSON.stringify({
        sender: myDisplayName,
        content: trimmed,
        type: 'CHAT',
      }),
    });

    setInputText('');
    inputRef.current?.focus();
  };

  // 전체 메신저 페이지(/chatting)에 직접 진입한 경우 중복 표시 방지
  if (!user || pathname === '/chatting') {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {/* 플로팅 채팅 팝오버 창 */}
      {isOpen && (
        <section
          className={`mb-3.5 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20 transition-all duration-200 ${
            isExpanded
              ? 'h-[min(640px,calc(100vh-120px))] w-[min(480px,calc(100vw-32px))]'
              : 'h-[min(520px,calc(100vh-125px))] w-[min(380px,calc(100vw-32px))]'
          }`}
        >
          {/* 헤더 */}
          <header className="flex shrink-0 items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold tracking-tight">
                  {department} 메신저
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-indigo-100">
                  {connState === 'connected' ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                      <span>실시간 연결됨 · {myDisplayName}</span>
                    </>
                  ) : connState === 'connecting' ? (
                    <>
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
                      <span>채팅방 연결 중...</span>
                    </>
                  ) : connState === 'error' ? (
                    <>
                      <WifiOff className="h-3 w-3 text-rose-200" />
                      <span>연결 끊김</span>
                    </>
                  ) : (
                    <span>채팅방 미연결</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {connState !== 'idle' && (
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  title="채팅방 나가기 (연결 종료)"
                  className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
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
                onClick={() => setIsOpen(false)}
                title="최소화 (백그라운드 연결 유지)"
                className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* 에러 배너 */}
          {errorMsg && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-rose-100 bg-rose-50 px-4 py-2 text-[11px] font-medium text-rose-700">
              <div className="flex min-w-0 items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={connectRoom}
                className="shrink-0 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700"
              >
                재연결
              </button>
            </div>
          )}

          {/* 본문: 미입장 상태 vs 실시간 대화 목록 */}
          {connState === 'idle' ? (
            <div className="flex flex-1 flex-col items-center justify-center bg-[#f6f8fb] px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                <Wifi className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-slate-800">
                {department} 채팅방에 입장할까요?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                입장하면 같은 부서 팀원들과 실시간으로 대화하고, 창을 닫아도 새 메시지 알림을 받을 수
                있습니다.
              </p>
              <button
                type="button"
                onClick={connectRoom}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" />
                채팅방 입장하기
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#f6f8fb] px-4 py-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                    {connState === 'connecting'
                      ? '채팅 서버에 연결하는 중입니다...'
                      : `${department} 팀원들에게 첫 메시지를 보내 보세요!`}
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.type === 'JOIN' || msg.type === 'LEAVE') {
                      return (
                        <div key={msg.id} className="flex justify-center py-0.5">
                          <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10.5px] font-semibold text-slate-600">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    const isMine = msg.sender === myDisplayName || msg.sender === user?.userId;

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMine && (
                          <img
                            src={getMemberAvatarUrl({ userId: msg.sender })}
                            alt={msg.sender}
                            className="h-7 w-7 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/resources/profileimg/human.png';
                            }}
                          />
                        )}

                        <div
                          className={`flex max-w-[76%] flex-col ${
                            isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          {!isMine && (
                            <span className="mb-0.5 ml-1 text-[10.5px] font-bold text-slate-500">
                              {msg.sender}
                            </span>
                          )}
                          <div className="flex items-end gap-1">
                            {isMine && (
                              <span className="shrink-0 text-[9.5px] text-slate-400">
                                {msg.time}
                              </span>
                            )}
                            <div
                              className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-2xs ${
                                isMine
                                  ? 'rounded-br-sm bg-indigo-600 text-white'
                                  : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-800'
                              }`}
                            >
                              {msg.content}
                            </div>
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

              {/* 메시지 입력 바 */}
              <form
                onSubmit={handleSendMessage}
                className="flex shrink-0 items-center gap-2 border-t border-slate-100 bg-white px-3.5 py-3"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  disabled={connState !== 'connected'}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    connState === 'connected'
                      ? `${department}에 메시지 보내기...`
                      : '연결 대기 중...'
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={connState !== 'connected' || !inputText.trim()}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="메시지 전송"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* 우측 하단 원형 플로팅 메신저 버튼 */}
      <div className="group relative flex items-center">
        {!isOpen && (
          <span className="pointer-events-none mr-3 hidden whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 opacity-0 shadow-md transition-all duration-150 group-hover:opacity-100 sm:inline-block">
            {department} 메신저
            {connState === 'connected' ? ' · 연결됨' : ''}
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleOpen}
          aria-label={isOpen ? '메신저 닫기' : `${department} 메신저 열기`}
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

          {/* 미확인 메시지 배지 */}
          {!isOpen && unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-extrabold text-white shadow-sm">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
