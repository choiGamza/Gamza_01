import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { GripHorizontal, Palette, Trash2 } from 'lucide-react';
import type {
  PersonalTaskItem,
  PersonalTaskUpdatePayload,
  StickyColor,
} from '@/types/task';

export const STICKY_THEMES: Record<
  StickyColor,
  {
    label: string;
    bodyBg: string;
    headerBg: string;
    border: string;
    swatch: string;
    text: string;
  }
> = {
  yellow: {
    label: '노랑',
    bodyBg: 'bg-[#fff7b8]',
    headerBg: 'bg-[#ffea85]',
    border: 'border-[#f3d96b]',
    swatch: 'bg-[#ffe066]',
    text: 'text-amber-950',
  },
  green: {
    label: '민트',
    bodyBg: 'bg-[#d9f9de]',
    headerBg: 'bg-[#b3f0be]',
    border: 'border-[#91df9f]',
    swatch: 'bg-[#7ee290]',
    text: 'text-emerald-950',
  },
  blue: {
    label: '하늘',
    bodyBg: 'bg-[#d9f0ff]',
    headerBg: 'bg-[#b0ddff]',
    border: 'border-[#8ec8f5]',
    swatch: 'bg-[#7cc4fa]',
    text: 'text-sky-950',
  },
  pink: {
    label: '핑크',
    bodyBg: 'bg-[#ffe0ee]',
    headerBg: 'bg-[#ffbddb]',
    border: 'border-[#f59ec5]',
    swatch: 'bg-[#f78fb9]',
    text: 'text-rose-950',
  },
  purple: {
    label: '라벤더',
    bodyBg: 'bg-[#ede1ff]',
    headerBg: 'bg-[#d7bfff]',
    border: 'border-[#bfa0f5]',
    swatch: 'bg-[#b794f4]',
    text: 'text-violet-950',
  },
  white: {
    label: '화이트',
    bodyBg: 'bg-white',
    headerBg: 'bg-slate-100',
    border: 'border-slate-200',
    swatch: 'bg-white',
    text: 'text-slate-800',
  },
};

export const STICKY_COLOR_KEYS: StickyColor[] = [
  'yellow',
  'green',
  'blue',
  'pink',
  'purple',
  'white',
];

const MAX_POS = 2400;
const TOP_AUTOSCROLL_ZONE = 115;
const BOTTOM_AUTOSCROLL_ZONE = 90;

interface StickyNoteCardProps {
  note: PersonalTaskItem;
  canvasRef: RefObject<HTMLDivElement | null>;
  autoFocus?: boolean;
  onBringToFront: (bid: number) => number;
  onDragStateChange?: (dragging: boolean) => void;
  onLocalChange: (bid: number, patch: Partial<PersonalTaskItem>) => void;
  onPersist: (bid: number, payload: PersonalTaskUpdatePayload) => Promise<void>;
  onRequestDelete: (note: PersonalTaskItem) => void;
}

export function StickyNoteCard({
  note,
  canvasRef,
  autoFocus = false,
  onBringToFront,
  onDragStateChange,
  onLocalChange,
  onPersist,
  onRequestDelete,
}: StickyNoteCardProps) {
  const theme = STICKY_THEMES[note.color] ?? STICKY_THEMES.yellow;
  const [text, setText] = useState(note.task);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [saveBadge, setSaveBadge] = useState<'idle' | 'saving' | 'saved'>('idle');

  const cardRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const lastSavedTextRef = useRef(note.task);

  // 드래그 / 리사이즈 시작점 참조
  const dragOriginRef = useRef<{
    pointerId: number;
    grabOffsetX: number;
    grabOffsetY: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    origX: number;
    origY: number;
    latestX: number;
    latestY: number;
    zIndex: number;
    moved: boolean;
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origW: number;
    origH: number;
    latestW: number;
    latestH: number;
    resized: boolean;
  } | null>(null);

  // 외부에서 note.task가 바뀌면 동기화
  useEffect(() => {
    setText(note.task);
    lastSavedTextRef.current = note.task;
  }, [note.task]);

  // 방금 생성된 스티커면 자동 포커스 + 텍스트 전체 선택해서 즉시 입력 가능
  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [autoFocus]);

  // 언마운트 시 타이머·rAF 정리
  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
      }
    };
  }, []);

  const flushTextSave = async (nextText: string) => {
    const trimmed = nextText.trim();
    if (!trimmed) {
      // 빈 문자열은 DB 저장하지 않고 기존 저장값 유지
      return;
    }
    if (trimmed === lastSavedTextRef.current.trim()) {
      return;
    }

    setSaveBadge('saving');
    try {
      await onPersist(note.bid, { task: trimmed });
      lastSavedTextRef.current = trimmed;
      onLocalChange(note.bid, { task: trimmed });
      setSaveBadge('saved');
      window.setTimeout(() => {
        setSaveBadge((prev) => (prev === 'saved' ? 'idle' : prev));
      }, 1500);
    } catch {
      setSaveBadge('idle');
    }
  };

  const handleTextChange = (value: string) => {
    setText(value);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      flushTextSave(value);
    }, 650);
  };

  const handleTextBlur = () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!text.trim()) {
      setText(lastSavedTextRef.current);
      return;
    }
    flushTextSave(text);
  };

  /* ==================== 캔버스 좌표 기준 드래그 위치 갱신 ==================== */
  const syncDragPosition = (clientX: number, clientY: number) => {
    const drag = dragOriginRef.current;
    if (!drag) return;

    drag.lastClientX = clientX;
    drag.lastClientY = clientY;

    if (
      Math.abs(clientX - drag.startClientX) > 2 ||
      Math.abs(clientY - drag.startClientY) > 2
    ) {
      drag.moved = true;
    }

    let nextX: number;
    let nextY: number;

    const canvasEl = canvasRef.current;
    if (canvasEl) {
      // 캔버스 실제 화면 좌표 기준으로 계산 → 스크롤이 변해도 커서와 1:1 고정
      const canvasRect = canvasEl.getBoundingClientRect();
      nextX = Math.round(clientX - canvasRect.left - drag.grabOffsetX);
      nextY = Math.round(clientY - canvasRect.top - drag.grabOffsetY);
    } else {
      nextX = Math.round(drag.origX + (clientX - drag.startClientX));
      nextY = Math.round(drag.origY + (clientY - drag.startClientY));
    }

    nextX = Math.max(0, Math.min(MAX_POS, nextX));
    nextY = Math.max(0, Math.min(MAX_POS, nextY));

    if (nextX !== drag.latestX || nextY !== drag.latestY) {
      drag.moved = true;
      drag.latestX = nextX;
      drag.latestY = nextY;
      onLocalChange(note.bid, { posX: nextX, posY: nextY });
    }
  };

  const stopAutoScroll = () => {
    if (autoScrollRafRef.current !== null) {
      window.cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  };

  // 드래그 중 휠 스크롤에도 스티커가 커서를 자연스럽게 따라오도록 동기화
  useEffect(() => {
    if (!isDragging) return;

    const handleWindowScroll = () => {
      const drag = dragOriginRef.current;
      if (!drag) return;
      syncDragPosition(drag.lastClientX, drag.lastClientY);
    };

    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleWindowScroll);
    };
  }, [isDragging]);

  /* ==================== 상단 바 드래그 이동 ==================== */
  const handleHeaderPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // 버튼 클릭 시에는 드래그 시작하지 않음
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const nextZ = onBringToFront(note.bid);
    setPaletteOpen(false);
    setIsDragging(true);
    onDragStateChange?.(true);

    const cardRect = cardRef.current?.getBoundingClientRect();
    const grabOffsetX = cardRect ? e.clientX - cardRect.left : 0;
    const grabOffsetY = cardRect ? e.clientY - cardRect.top : 0;

    dragOriginRef.current = {
      pointerId: e.pointerId,
      grabOffsetX,
      grabOffsetY,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      origX: note.posX,
      origY: note.posY,
      latestX: note.posX,
      latestY: note.posY,
      zIndex: nextZ,
      moved: false,
    };

    // 화면 상/하단 가장자리 근접 시 부드러운 자동 스크롤 루프 시작
    stopAutoScroll();
    const stepAutoScroll = () => {
      const drag = dragOriginRef.current;
      if (!drag) {
        autoScrollRafRef.current = null;
        return;
      }

      let scrollDeltaY = 0;
      if (drag.lastClientY < TOP_AUTOSCROLL_ZONE && window.scrollY > 0) {
        const ratio = Math.min(1, (TOP_AUTOSCROLL_ZONE - drag.lastClientY) / TOP_AUTOSCROLL_ZONE);
        scrollDeltaY = -(Math.round(ratio * 18) + 4);
      } else {
        const distFromBottom = window.innerHeight - drag.lastClientY;
        if (distFromBottom < BOTTOM_AUTOSCROLL_ZONE && drag.latestY < MAX_POS - 40) {
          const ratio = Math.min(1, (BOTTOM_AUTOSCROLL_ZONE - distFromBottom) / BOTTOM_AUTOSCROLL_ZONE);
          scrollDeltaY = Math.round(ratio * 18) + 4;
        }
      }

      if (scrollDeltaY !== 0) {
        window.scrollBy(0, scrollDeltaY);
        syncDragPosition(drag.lastClientX, drag.lastClientY);
      }

      autoScrollRafRef.current = window.requestAnimationFrame(stepAutoScroll);
    };
    autoScrollRafRef.current = window.requestAnimationFrame(stepAutoScroll);
  };

  const handleHeaderPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    syncDragPosition(e.clientX, e.clientY);
  };

  const handleHeaderPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragOriginRef.current = null;
    stopAutoScroll();
    setIsDragging(false);
    onDragStateChange?.(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (drag.moved) {
      onPersist(note.bid, {
        posX: drag.latestX,
        posY: drag.latestY,
        zIndex: drag.zIndex,
      });
    } else if (drag.zIndex !== note.zIndex) {
      onPersist(note.bid, { zIndex: drag.zIndex });
    }
  };

  /* ==================== 우측 하단 모서리 크기 조절 ==================== */
  const handleResizePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    onBringToFront(note.bid);
    setIsResizing(true);
    onDragStateChange?.(true);

    resizeOriginRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origW: note.width,
      origH: note.height,
      latestW: note.width,
      latestH: note.height,
      resized: false,
    };
  };

  const handleResizePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rs = resizeOriginRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;

    const dx = e.clientX - rs.startClientX;
    const dy = e.clientY - rs.startClientY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      rs.resized = true;
    }

    const nextW = Math.min(560, Math.max(200, Math.round(rs.origW + dx)));
    const nextH = Math.min(520, Math.max(160, Math.round(rs.origH + dy)));
    rs.latestW = nextW;
    rs.latestH = nextH;

    onLocalChange(note.bid, { width: nextW, height: nextH });
  };

  const handleResizePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const rs = resizeOriginRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;
    resizeOriginRef.current = null;
    setIsResizing(false);
    onDragStateChange?.(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (rs.resized) {
      onPersist(note.bid, {
        width: rs.latestW,
        height: rs.latestH,
      });
    }
  };

  const handlePickColor = (color: StickyColor) => {
    setPaletteOpen(false);
    if (color === note.color) return;
    onLocalChange(note.bid, { color });
    onPersist(note.bid, { color });
  };

  return (
    <div
      ref={cardRef}
      onMouseDown={() => onBringToFront(note.bid)}
      style={{
        left: `${note.posX}px`,
        top: `${note.posY}px`,
        width: `${note.width}px`,
        height: `${note.height}px`,
        zIndex: note.zIndex,
      }}
      className={`absolute flex flex-col overflow-hidden rounded-xl border ${theme.border} ${theme.bodyBg} ${theme.text} transition-shadow ${
        isDragging || isResizing
          ? 'select-none shadow-2xl ring-2 ring-indigo-500/30'
          : 'shadow-md hover:shadow-lg'
      }`}
    >
      {/* 상단 드래그 헤더 바 */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        onPointerCancel={handleHeaderPointerUp}
        className={`relative flex h-9 shrink-0 touch-none items-center justify-between border-b ${theme.border} ${theme.headerBg} px-2.5 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        title="드래그해서 원하는 위치로 옮기세요"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-65">
          <GripHorizontal className="h-3.5 w-3.5" />
          <span className="truncate">{note.rdate || '방금 작성'}</span>
        </div>

        <div className="flex items-center gap-0.5">
          {saveBadge === 'saving' && (
            <span className="mr-1 text-[10px] font-semibold opacity-60">저장중...</span>
          )}
          {saveBadge === 'saved' && (
            <span className="mr-1 text-[10px] font-bold text-emerald-700">저장됨 ✓</span>
          )}

          <button
            type="button"
            onClick={() => setPaletteOpen((prev) => !prev)}
            className="rounded-md p-1 opacity-70 transition-colors hover:bg-black/10 hover:opacity-100"
            title="스티커 색상 변경"
            aria-label="색상 변경"
          >
            <Palette className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(note)}
            className="rounded-md p-1 opacity-70 transition-colors hover:bg-rose-500/20 hover:text-rose-700 hover:opacity-100"
            title="메모 삭제"
            aria-label="메모 삭제"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 색상 선택 팝오버 */}
        {paletteOpen && (
          <div
            className="absolute right-2 top-9 z-30 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {STICKY_COLOR_KEYS.map((key) => {
              const t = STICKY_THEMES[key];
              const active = key === note.color;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePickColor(key)}
                  title={t.label}
                  className={`h-5 w-5 rounded-full border border-slate-300 ${t.swatch} transition-transform hover:scale-110 ${
                    active ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* 본문: 클릭해서 바로 작성 + 자동 저장 */}
      <textarea
        ref={textareaRef}
        value={text}
        maxLength={500}
        onChange={(e) => handleTextChange(e.target.value)}
        onBlur={handleTextBlur}
        placeholder="여기에 자유롭게 메모하세요..."
        className={`flex-1 resize-none bg-transparent p-3.5 text-[13.5px] leading-relaxed font-medium ${theme.text} placeholder:opacity-45 focus:outline-none`}
      />

      {/* 하단 상태 + 우측 하단 리사이즈 핸들 */}
      <div className="flex h-6 shrink-0 items-center justify-between px-3 pb-1 text-[10px] opacity-45">
        <span>{text.length}/500</span>
        <div
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onPointerCancel={handleResizePointerUp}
          title="드래그해 크기 조절"
          className="-mr-1.5 flex h-5 w-5 touch-none cursor-nwse-resize items-end justify-end p-1"
        >
          <svg
            viewBox="0 0 10 10"
            className="h-2.5 w-2.5 opacity-70"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M9 3L3 9M9 6.5L6.5 9" />
          </svg>
        </div>
      </div>
    </div>
  );
}
