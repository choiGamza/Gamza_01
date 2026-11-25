import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Client, type IMessage } from '@stomp/stompjs';
import {
  AlertTriangle,
  LogIn,
  LogOut,
  MessageSquare,
  Send,
  Users,
  Wifi,
  WifiOff,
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
  const now = new Date();
  return now.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function MessengerPage() {
  const { user } = useAuth();
  const department = (user?.department || '공통').replace(/\//g, '').trim() || '공통';
  const myDisplayName = user?.userName || user?.userId || '사용자';

  const [connState, setConnState] = useState<ConnectionState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [inputText, setInputText] = useState('');

  const clientRef = useRef<Client | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 새 메시지가 올 때마다 하단으로 부드럽게 스크롤
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 페이지 언마운트 시 STOMP 연결 안전 해제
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
        ? `${sender}님이 채팅방에 입장했습니다.`
        : type === 'LEAVE'
          ? `${sender}님이 채팅방에서 나갔습니다.`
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
  };

  const handleJoinRoom = () => {
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }

    setErrorMsg(null);
    setMessages([]);
    setConnState('connecting');

    // Spring SockJS는 표준 WebSocket 엔드포인트(/ws/websocket)를 함께 제공합니다.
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

        // 1. 내 부서 채팅방 토픽 구독
        stompClient.subscribe(`/topic/public/${department}`, (msg) => {
          appendMessage(msg, false);
        });

        // 2. 입장/퇴장 알림 토픽 구독
        stompClient.subscribe('/topic/public', (msg) => {
          appendMessage(msg, true);
        });

        // 3. 입장 알림 전송
        stompClient.publish({
          destination: '/app/chat.addUser',
          body: JSON.stringify({
            sender: myDisplayName,
            type: 'JOIN',
          }),
        });

        setTimeout(() => inputRef.current?.focus(), 50);
      },
      onStompError: (frame) => {
        setConnState('error');
        setErrorMsg(
          frame.headers.message || '채팅 브로커 오류가 발생했습니다. 로그인 상태를 확인해 주세요.',
        );
      },
      onWebSocketError: () => {
        setConnState('error');
        setErrorMsg(
          '웹소켓 서버에 연결할 수 없습니다. Spring Boot 서버(8080)가 실행 중인지 확인해 주세요.',
        );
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
    setConnState('idle');
    setErrorMsg(null);
    setMessages([]);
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

  const isInRoom = connState !== 'idle';

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          부서 실시간 메신저
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          WebSocket(STOMP) 기반으로 같은 부서 팀원들과 지연 없이 실시간 대화를 나눌 수 있습니다.
        </p>
      </div>

      {!isInRoom ? (
        /* 입장 전 대기 화면 */
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/25">
            <MessageSquare className="h-8 w-8" />
          </div>

          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600">
            <Users className="h-3.5 w-3.5" />
            {department} 전용 채팅방
          </div>

          <h2 className="mt-3 text-xl font-extrabold text-slate-900">
            {myDisplayName}님, 채팅방에 입장할까요?
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            입장하시면 <strong>{department}</strong> 소속 동료들에게 입장 알림이 표시되고 실시간
            대화가 시작됩니다.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left">
            <img
              src={getMemberAvatarUrl(user)}
              alt={myDisplayName}
              className="h-10 w-10 rounded-full border border-indigo-200 object-cover"
              onError={(e) => {
                e.currentTarget.src = '/resources/profileimg/human.png';
              }}
            />
            <div>
              <div className="text-sm font-bold text-slate-800">{myDisplayName}</div>
              <div className="text-xs text-slate-500">
                {department} · {user?.position || '사원'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleJoinRoom}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition-colors hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" />
            {department} 채팅방 입장하기
          </button>
        </section>
      ) : (
        /* 채팅방 내부 화면 */
        <section className="flex h-[calc(100vh-220px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {/* 채팅방 상단 헤더 */}
          <header className="flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">{department} 채팅방</h2>
                  {connState === 'connected' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <Wifi className="h-3 w-3" />
                      실시간 연결됨
                    </span>
                  ) : connState === 'connecting' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      연결 중...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      <WifiOff className="h-3 w-3" />
                      연결 끊김
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">대화명: {myDisplayName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              나가기
            </button>
          </header>

          {/* 에러 배너 */}
          {errorMsg && (
            <div className="flex items-center justify-between gap-2 border-b border-rose-100 bg-rose-50 px-6 py-2.5 text-xs font-medium text-rose-700">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleJoinRoom}
                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
              >
                재연결
              </button>
            </div>
          )}

          {/* 메시지 리스트 영역 */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f6f8fb] px-6 py-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                {connState === 'connecting'
                  ? '채팅 서버에 연결하는 중입니다...'
                  : '대화가 시작되었습니다. 첫 메시지를 보내 보세요!'}
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.type === 'JOIN' || msg.type === 'LEAVE') {
                  return (
                    <div key={msg.id} className="flex justify-center py-1">
                      <span className="rounded-full bg-slate-200/80 px-3.5 py-1 text-[11px] font-semibold text-slate-600">
                        {msg.content}
                      </span>
                    </div>
                  );
                }

                const isMine = msg.sender === myDisplayName || msg.sender === user?.userId;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2.5 ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMine && (
                      <img
                        src={getMemberAvatarUrl({ userId: msg.sender })}
                        alt={msg.sender}
                        className="h-8 w-8 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/resources/profileimg/human.png';
                        }}
                      />
                    )}

                    <div
                      className={`flex max-w-[72%] flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      {!isMine && (
                        <span className="mb-1 ml-1 text-[11px] font-bold text-slate-600">
                          {msg.sender}
                        </span>
                      )}
                      <div className="flex items-end gap-1.5">
                        {isMine && (
                          <span className="shrink-0 text-[10px] text-slate-400">{msg.time}</span>
                        )}
                        <div
                          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-2xs ${
                            isMine
                              ? 'rounded-br-sm bg-indigo-600 text-white'
                              : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-800'
                          }`}
                        >
                          {msg.content}
                        </div>
                        {!isMine && (
                          <span className="shrink-0 text-[10px] text-slate-400">{msg.time}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* 하단 메시지 입력창 */}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2.5 border-t border-slate-100 bg-white px-5 py-3.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              disabled={connState !== 'connected'}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                connState === 'connected'
                  ? `${department} 팀원들에게 메시지 보내기...`
                  : '채팅 서버에 연결되면 입력할 수 있습니다...'
              }
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={connState !== 'connected' || !inputText.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              전송
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
