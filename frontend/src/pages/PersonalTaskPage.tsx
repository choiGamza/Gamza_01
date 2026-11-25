import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Pencil,
  Plus,
  Search,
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
import type { PersonalTaskItem } from '@/types/task';

export function PersonalTaskPage() {
  const [tasks, setTasks] = useState<PersonalTaskItem[]>([]);
  const [newTask, setNewTask] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 인라인 수정 상태
  const [editingBid, setEditingBid] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [savingBid, setSavingBid] = useState<number | null>(null);

  // 삭제 확인 상태
  const [deleteTarget, setDeleteTarget] = useState<PersonalTaskItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchPersonalTasks();
      setTasks(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '업무일지를 불러오지 못했습니다.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const filteredTasks = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        (t.task ?? '').toLowerCase().includes(q) || (t.rdate ?? '').toLowerCase().includes(q),
    );
  }, [tasks, keyword]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed) return;

    setCreating(true);
    setBanner(null);
    try {
      const created = await createPersonalTask(trimmed);
      setTasks((prev) => [created, ...prev]);
      setNewTask('');
      setBanner({ type: 'success', text: '새 업무일지가 등록되었습니다.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '업무일지 등록에 실패했습니다.'),
      });
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (item: PersonalTaskItem) => {
    setEditingBid(item.bid);
    setEditValue(item.task);
  };

  const cancelEdit = () => {
    setEditingBid(null);
    setEditValue('');
  };

  const handleSaveEdit = async (bid: number) => {
    const trimmed = editValue.trim();
    if (!trimmed) {
      setBanner({ type: 'error', text: '수정할 업무 내용을 입력해 주세요.' });
      return;
    }

    setSavingBid(bid);
    try {
      await updatePersonalTask(bid, trimmed);
      setTasks((prev) => prev.map((t) => (t.bid === bid ? { ...t, task: trimmed } : t)));
      setEditingBid(null);
      setEditValue('');
      setBanner({ type: 'success', text: '업무일지가 수정되었습니다.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '업무일지 수정에 실패했습니다.'),
      });
    } finally {
      setSavingBid(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePersonalTask(deleteTarget.bid);
      setTasks((prev) => prev.filter((t) => t.bid !== deleteTarget.bid));
      setDeleteTarget(null);
      setBanner({ type: 'success', text: '업무일지가 삭제되었습니다.' });
    } catch (err) {
      setDeleteTarget(null);
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '업무일지 삭제에 실패했습니다.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">나의 업무일지</h1>
          <p className="mt-1 text-sm text-slate-500">
            오늘 처리한 업무와 할 일을 빠르게 기록하고 수정·관리하세요.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-xs sm:self-auto">
          <ClipboardList className="h-3.5 w-3.5 text-indigo-500" />
          총 기록 <strong className="text-slate-900">{tasks.length}</strong>건
        </div>
      </div>

      {/* 알림 배너 */}
      {banner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 빠른 업무 등록 폼 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="오늘 진행한 업무나 메모를 입력하세요... (Enter로 즉시 등록)"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={creating || !newTask.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {creating ? '등록 중...' : '업무 추가'}
          </button>
        </form>
      </section>

      {/* 업무일지 목록 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            등록된 업무일지{' '}
            <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-600">
              {filteredTasks.length}
            </span>
          </h2>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="업무 내용 또는 날짜 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ClipboardList className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              {keyword ? '검색 조건에 맞는 업무일지가 없습니다.' : '등록된 업무일지가 없습니다.'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              위 입력창에서 오늘의 업무를 간편하게 추가해 보세요.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTasks.map((item) => {
              const isEditing = editingBid === item.bid;
              const isSaving = savingBid === item.bid;

              return (
                <li
                  key={item.bid}
                  className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
                >
                  {isEditing ? (
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveEdit(item.bid);
                          } else if (e.key === 'Escape') {
                            cancelEdit();
                          }
                        }}
                        className="flex-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSaveEdit(item.bid)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          저장
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-slate-800">
                          {item.task}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{item.rdate || '오늘'}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          삭제
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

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
              이 업무일지를 삭제할까요?
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{deleteTarget.task}</p>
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
