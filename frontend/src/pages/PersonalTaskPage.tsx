import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  createPersonalTask,
  deletePersonalTask,
  fetchPersonalTasks,
  updatePersonalTask,
} from '@/api/task';
import { extractErrorMessage } from '@/api/client';
import {
  STICKY_COLOR_KEYS,
  STICKY_THEMES,
  StickyNoteCard,
} from '@/components/task/StickyNoteCard';
import type {
  PersonalTaskItem,
  PersonalTaskUpdatePayload,
  StickyColor,
} from '@/types/task';

export function PersonalTaskPage() {
  const [notes, setNotes] = useState<PersonalTaskItem[]>([]);
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [selectedColor, setSelectedColor] = useState<StickyColor>('yellow');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [newlyCreatedBid, setNewlyCreatedBid] = useState<number | null>(null);
  const [syncText, setSyncText] = useState<string>('DB 동기화 준비됨');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // 드래그/리사이즈 중에는 보드 높이가 줄어들어 스크롤이 튀지 않도록 최소 높이 고정
  const [lockedMinHeight, setLockedMinHeight] = useState<number | null>(null);

  // 삭제 확인 모달
  const [deleteTarget, setDeleteTarget] = useState<PersonalTaskItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<PersonalTaskItem[]>([]);
  const boardHeightRef = useRef<number>(640);

  notesRef.current = notes;

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const list = await fetchPersonalTasks();
      setNotes(list);
      setSyncText('모든 메모 DB 동기화됨');
    } catch (err) {
      setErrorBanner(extractErrorMessage(err, '업무일지 스티커를 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  // 검색 필터링
  const filteredNotes = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.task ?? '').toLowerCase().includes(q) || (n.rdate ?? '').toLowerCase().includes(q),
    );
  }, [notes, keyword]);

  // 캔버스 최소 높이: 아래로 내릴 때는 자연스럽게 확장, 드래그 중 위로 올릴 때는 높이 고정(스크롤 튐 방지)
  const naturalBoardHeight = useMemo(() => {
    const maxBottom = filteredNotes.reduce((max, n) => Math.max(max, n.posY + n.height + 120), 640);
    return Math.max(640, maxBottom);
  }, [filteredNotes]);

  const boardHeight =
    lockedMinHeight !== null ? Math.max(naturalBoardHeight, lockedMinHeight) : naturalBoardHeight;

  boardHeightRef.current = boardHeight;

  const handleDragStateChange = useCallback((dragging: boolean) => {
    if (dragging) {
      setLockedMinHeight(boardHeightRef.current);
    } else {
      setLockedMinHeight(null);
    }
  }, []);

  // 클릭한 스티커를 맨 앞(zIndex 최댓값 + 1)으로 올리기 (동기 계산으로 React 배치 오차 방지)
  const handleBringToFront = useCallback((bid: number): number => {
    const current = notesRef.current;
    const currentMax = current.reduce((m, n) => Math.max(m, n.zIndex || 1), 1);
    const target = current.find((n) => n.bid === bid);

    if (target && target.zIndex === currentMax && current.length > 0) {
      return currentMax;
    }

    const nextZ = currentMax + 1;
    setNotes((prev) => prev.map((n) => (n.bid === bid ? { ...n, zIndex: nextZ } : n)));
    return nextZ;
  }, []);

  // 드래그/리사이즈 중 즉각적인 60fps UI 갱신
  const handleLocalChange = useCallback((bid: number, patch: Partial<PersonalTaskItem>) => {
    setNotes((prev) => prev.map((n) => (n.bid === bid ? { ...n, ...patch } : n)));
  }, []);

  // 드래그 완료 / 리사이즈 완료 / 자동 저장 시 DB 반영
  const handlePersist = useCallback(async (bid: number, payload: PersonalTaskUpdatePayload) => {
    setSyncText('DB 저장 중...');
    try {
      await updatePersonalTask(bid, payload);
      setSyncText('모든 변경사항 DB 저장됨');
    } catch (err) {
      setErrorBanner(extractErrorMessage(err, '메모 저장에 실패했습니다.'));
      setSyncText('저장 오류');
    }
  }, []);

  // 새 스티커 생성 (겹치지 않는 위치 자동 계산)
  const handleCreateSticky = async (colorOverride?: StickyColor) => {
    const color = colorOverride ?? selectedColor;
    setCreating(true);
    setErrorBanner(null);

    const boardWidth = boardRef.current?.clientWidth || 960;
    const cols = Math.max(1, Math.floor((boardWidth - 28) / 304));
    const idx = notes.length;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const offsetJitter = (idx % 3) * 10;

    const posX = Math.max(16, 28 + col * 304 + offsetJitter);
    const posY = Math.max(16, 28 + row * 248 + offsetJitter);
    const maxZ = notes.reduce((m, n) => Math.max(m, n.zIndex || 1), 1);

    try {
      const created = await createPersonalTask({
        task: '새 메모를 입력하세요...',
        color,
        posX,
        posY,
        width: 280,
        height: 220,
        zIndex: maxZ + 1,
      });
      setNotes((prev) => [...prev, created]);
      setNewlyCreatedBid(created.bid);
      setViewMode('board');
      setSyncText('새 스티커 저장됨');
    } catch (err) {
      setErrorBanner(extractErrorMessage(err, '새 스티커 생성에 실패했습니다.'));
    } finally {
      setCreating(false);
    }
  };

  // 흩어진 스티커들을 깔끔한 바둑판으로 자동 정렬 + DB 일괄 저장
  const handleAutoArrange = async () => {
    if (notes.length === 0) return;
    setArranging(true);
    setErrorBanner(null);
    setSyncText('스티커 정렬 저장 중...');

    const boardWidth = boardRef.current?.clientWidth || 960;
    const cardW = 280;
    const cardH = 220;
    const gap = 24;
    const cols = Math.max(1, Math.floor((boardWidth - 28) / (cardW + gap)));

    const arranged = notes.map((note, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        ...note,
        posX: 28 + col * (cardW + gap),
        posY: 28 + row * (cardH + gap),
        width: cardW,
        height: cardH,
        zIndex: idx + 1,
      };
    });

    setNotes(arranged);
    try {
      await Promise.all(
        arranged.map((n) =>
          updatePersonalTask(n.bid, {
            posX: n.posX,
            posY: n.posY,
            width: n.width,
            height: n.height,
            zIndex: n.zIndex,
          }),
        ),
      );
      setSyncText('자동 정렬 DB 저장 완료');
    } catch (err) {
      setErrorBanner(extractErrorMessage(err, '정렬 위치 저장 중 일부 오류가 발생했습니다.'));
    } finally {
      setArranging(false);
    }
  };

  // 스티커 삭제 확정
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePersonalTask(deleteTarget.bid);
      setNotes((prev) => prev.filter((n) => n.bid !== deleteTarget.bid));
      setDeleteTarget(null);
      setSyncText('메모 삭제 완료');
    } catch (err) {
      setDeleteTarget(null);
      setErrorBanner(extractErrorMessage(err, '메모 삭제에 실패했습니다.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            나의 업무일지 <span className="text-base font-semibold text-indigo-500">스티커 보드</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Windows 스티커 메모처럼 자유롭게 드래그·크기 조절하며 작성하세요. 모든 위치·색상·내용은 DB에 자동 저장됩니다.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {syncText}
          </span>
        </div>
      </div>

      {/* 에러 배너 */}
      {errorBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 상단 스티커 툴바 */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs">
        {/* 좌측: 새 스티커 버튼 + 기본 색상 선택 + 자동 정렬 */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={creating}
            onClick={() => handleCreateSticky()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {creating ? '생성 중...' : '새 스티커'}
          </button>

          {/* 새 스티커 기본 색상 팔레트 */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5">
            {STICKY_COLOR_KEYS.map((colorKey) => {
              const t = STICKY_THEMES[colorKey];
              const active = selectedColor === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => setSelectedColor(colorKey)}
                  title={`새 스티커 색상: ${t.label}`}
                  className={`h-5 w-5 rounded-full border border-slate-300 ${t.swatch} transition-transform hover:scale-110 ${
                    active ? 'scale-110 ring-2 ring-indigo-500 ring-offset-1' : ''
                  }`}
                />
              );
            })}
          </div>

          {viewMode === 'board' && notes.length > 0 && (
            <button
              type="button"
              disabled={arranging}
              onClick={handleAutoArrange}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50"
              title="흩어진 스티커들을 바둑판으로 깔끔하게 정렬합니다"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              {arranging ? '정렬 중...' : '자동 정렬'}
            </button>
          )}
        </div>

        {/* 우측: 검색 + 보기 모드 전환 (보드 / 리스트) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-52 sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="메모 내용 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'board'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              보드
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              리스트
            </button>
          </div>
        </div>
      </section>

      {/* 본문 영역: 스티커 보드 OR 리스트 뷰 */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-xl bg-amber-50/70" />
          ))}
        </div>
      ) : viewMode === 'board' ? (
        /* ===== 스티커 메모 보드 (도트 그리드 캔버스) ===== */
        <section
          ref={boardRef}
          style={{
            minHeight: `${boardHeight}px`,
            backgroundImage: 'radial-gradient(#cbd5e1 1.1px, transparent 1.1px)',
            backgroundSize: '22px 22px',
          }}
          className="relative w-full overflow-x-auto rounded-2xl border border-slate-200/90 bg-[#f8fafc] shadow-inner"
        >
          {filteredNotes.length === 0 ? (
            <div className="flex h-[560px] flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-xs">
                <ClipboardList className="h-8 w-8" />
              </div>
              <p className="mt-4 text-base font-bold text-slate-700">
                {keyword ? '검색 조건에 맞는 스티커가 없습니다.' : '아직 붙여둔 스티커 메모가 없습니다.'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                상단의 <strong>&apos;+ 새 스티커&apos;</strong> 버튼을 눌러 첫 메모를 붙여 보세요!
              </p>
              {!keyword && (
                <button
                  type="button"
                  onClick={() => handleCreateSticky()}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />첫 스티커 만들기
                </button>
              )}
            </div>
          ) : (
            <div
              ref={canvasRef}
              className="relative min-w-[640px]"
              style={{ height: `${boardHeight}px` }}
            >
              {filteredNotes.map((note) => (
                <StickyNoteCard
                  key={note.bid}
                  note={note}
                  canvasRef={canvasRef}
                  autoFocus={note.bid === newlyCreatedBid}
                  onBringToFront={handleBringToFront}
                  onDragStateChange={handleDragStateChange}
                  onLocalChange={handleLocalChange}
                  onPersist={handlePersist}
                  onRequestDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        /* ===== 리스트 보기 모드 ===== */
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {filteredNotes.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              표시할 업무일지가 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredNotes.map((note) => {
                const theme = STICKY_THEMES[note.color] ?? STICKY_THEMES.yellow;
                return (
                  <li
                    key={note.bid}
                    className="flex items-start justify-between gap-4 px-6 py-4 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300 ${theme.swatch}`}
                        title={`색상: ${theme.label}`}
                      />
                      <div className="min-w-0">
                        <p className="whitespace-pre-wrap break-words text-sm font-medium text-slate-800">
                          {note.task}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{note.rdate || '오늘'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(note)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      삭제
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* 삭제 확인 모달 */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              이 스티커 메모를 삭제할까요?
            </h3>
            <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-sm text-slate-500">
              {deleteTarget.task}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
