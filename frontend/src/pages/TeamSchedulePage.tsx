import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Circle,
  FolderKanban,
  FolderPlus,
  Layers,
  Paperclip,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  addProjectTaskCategory,
  addProjectTaskDetail,
  createProject,
  deleteProject,
  fetchMyProjects,
  fetchProjectDetail,
  updateProjectDetailProgress,
} from '@/api/task';
import { fetchMembers, getMemberAvatarUrl } from '@/api/organization';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/types/auth';
import type { ProjectDetailResponse, ProjectSummary, ProjectTaskDetail } from '@/types/task';

export function TeamSchedulePage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [detail, setDetail] = useState<ProjectDetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 업무 분류 추가 입력
  const [newCategory, setNewCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // 분류별 세부 업무 추가 입력값 맵
  const [detailInputs, setDetailInputs] = useState<Record<string, string>>({});
  const [addingDetailTask, setAddingDetailTask] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  // 새 프로젝트 생성 모달
  const [createOpen, setCreateOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [allMembers, setAllMembers] = useState<User[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);

  // 프로젝트 삭제 모달
  const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);

  const loadProjects = useCallback(async (preferredNumber?: number | null) => {
    setLoadingList(true);
    try {
      const list = await fetchMyProjects();
      setProjects(list);
      setSelectedNumber((prev) => {
        if (preferredNumber && list.some((p) => p.number === preferredNumber)) {
          return preferredNumber;
        }
        if (prev && list.some((p) => p.number === prev)) {
          return prev;
        }
        return list[0]?.number ?? null;
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '팀 프로젝트 목록을 불러오지 못했습니다.'),
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadProjectDetail = useCallback(async (projectNumber: number) => {
    setLoadingDetail(true);
    try {
      const data = await fetchProjectDetail(projectNumber);
      setDetail(data);
    } catch (err) {
      setDetail(null);
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '프로젝트 상세 정보를 불러오지 못했습니다.'),
      });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (selectedNumber !== null) {
      loadProjectDetail(selectedNumber);
    } else {
      setDetail(null);
    }
  }, [selectedNumber, loadProjectDetail]);

  const activeProject = useMemo(
    () => projects.find((p) => p.number === selectedNumber) ?? null,
    [projects, selectedNumber],
  );

  // 세부 업무를 업무 분류별로 묶기 (분류 목록에 없지만 세부 업무에 있는 분류도 포함)
  const groupedTasks = useMemo(() => {
    if (!detail) return [] as Array<{ category: string; items: ProjectTaskDetail[] }>;
    const map = new Map<string, ProjectTaskDetail[]>();
    detail.tasks.forEach((cat) => map.set(cat, []));
    detail.details.forEach((d) => {
      const list = map.get(d.task) ?? [];
      list.push(d);
      map.set(d.task, list);
    });
    return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
  }, [detail]);

  const openCreateModal = async () => {
    setNewProjectTitle('');
    setSelectedMembers([]);
    setCreateError(null);
    setCreateOpen(true);
    try {
      const list = await fetchMembers();
      setAllMembers(list);
    } catch {
      setAllMembers([]);
    }
  };

  const toggleMemberSelection = (userId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) {
      setCreateError('프로젝트 제목을 입력해 주세요.');
      return;
    }

    setCreatingProject(true);
    setCreateError(null);
    try {
      const createdNo = await createProject({
        title: newProjectTitle.trim(),
        members: selectedMembers,
      });
      setCreateOpen(false);
      setBanner({ type: 'success', text: `'${newProjectTitle.trim()}' 프로젝트가 생성되었습니다.` });
      await loadProjects(createdNo);
    } catch (err) {
      setCreateError(extractErrorMessage(err, '프로젝트 생성에 실패했습니다.'));
    } finally {
      setCreatingProject(false);
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedNumber === null || !newCategory.trim()) return;

    setAddingCategory(true);
    setBanner(null);
    try {
      await addProjectTaskCategory(selectedNumber, newCategory.trim());
      setNewCategory('');
      await loadProjectDetail(selectedNumber);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '업무 분류 추가에 실패했습니다.'),
      });
    } finally {
      setAddingCategory(false);
    }
  };

  const handleAddDetail = async (category: string) => {
    if (selectedNumber === null) return;
    const text = (detailInputs[category] || '').trim();
    if (!text) return;

    setAddingDetailTask(category);
    setBanner(null);
    try {
      await addProjectTaskDetail(selectedNumber, category, text);
      setDetailInputs((prev) => ({ ...prev, [category]: '' }));
      await Promise.all([loadProjectDetail(selectedNumber), loadProjects(selectedNumber)]);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '세부 업무 추가에 실패했습니다.'),
      });
    } finally {
      setAddingDetailTask(null);
    }
  };

  const handleToggleDetail = async (item: ProjectTaskDetail) => {
    if (selectedNumber === null) return;
    const key = `${item.task}::${item.taskdetail}`;
    const nextProgress = item.progress === 'complete' ? 'process' : 'complete';

    setTogglingKey(key);
    try {
      const updatedPercent = await updateProjectDetailProgress(
        selectedNumber,
        item.task,
        item.taskdetail,
        nextProgress,
      );

      // 즉시 로컬 상태 반영 (깜빡임 없는 반응!)
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              details: prev.details.map((d) =>
                d.task === item.task && d.taskdetail === item.taskdetail
                  ? { ...d, progress: nextProgress }
                  : d,
              ),
            }
          : prev,
      );
      setProjects((prev) =>
        prev.map((p) => {
          if (p.number !== selectedNumber) return p;
          const delta = nextProgress === 'complete' ? 1 : -1;
          return {
            ...p,
            progress: updatedPercent,
            sucess: Math.max(0, p.sucess + delta),
          };
        }),
      );
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '진행 상태 변경에 실패했습니다.'),
      });
    } finally {
      setTogglingKey(null);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteTarget) return;
    setDeletingProject(true);
    try {
      await deleteProject(deleteTarget.number);
      const removedTitle = deleteTarget.title;
      setDeleteTarget(null);
      setBanner({ type: 'success', text: `'${removedTitle}' 프로젝트가 삭제되었습니다.` });
      await loadProjects(null);
    } catch (err) {
      setDeleteTarget(null);
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '프로젝트 삭제에 실패했습니다.'),
      });
    } finally {
      setDeletingProject(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            팀 일정 / 프로젝트
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            참여 중인 팀 프로젝트의 업무 분류와 세부 체크리스트를 관리하고 진행률을 실시간 추적합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
        >
          <FolderPlus className="h-4 w-4" />
          새 프로젝트
        </button>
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

      {/* 좌측 프로젝트 목록 + 우측 선택된 프로젝트 상세 워크스페이스 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 좌측: 프로젝트 목록 */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-700">내 참여 프로젝트</h2>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-600">
              {projects.length}개
            </span>
          </div>

          {loadingList ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
              <FolderKanban className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-600">
                참여 중인 프로젝트가 없습니다.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-100"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                첫 프로젝트 만들기
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {projects.map((proj) => {
                const isSelected = proj.number === selectedNumber;
                const progress = Math.min(100, Math.max(0, proj.progress || 0));

                return (
                  <button
                    key={proj.number}
                    type="button"
                    onClick={() => setSelectedNumber(proj.number)}
                    className={`w-full rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-white shadow-md shadow-indigo-500/10 ring-2 ring-indigo-500/20'
                        : 'border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-extrabold text-slate-900">
                        {proj.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          progress >= 100
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-indigo-50 text-indigo-600'
                        }`}
                      >
                        {progress}%
                      </span>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progress >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        완료 <strong className="text-slate-600">{proj.sucess}</strong> /{' '}
                        {proj.totalprogress}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {proj.date || '-'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* 우측: 선택된 프로젝트 상세 워크스페이스 */}
        <section className="lg:col-span-8">
          {!activeProject ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
              <FolderKanban className="h-12 w-12 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-600">
                왼쪽에서 프로젝트를 선택하거나 새 프로젝트를 만들어 보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 프로젝트 상단 헤더 + 진행률 */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-600">
                      Project #{activeProject.number}
                    </span>
                    <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                      {activeProject.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      생성일: {activeProject.date || '-'} · 완료된 세부 업무 {activeProject.sucess}개
                      / 전체 {activeProject.totalprogress}개
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeProject)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    프로젝트 삭제
                  </button>
                </div>

                {/* 전체 진행률 바 */}
                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600">전체 진행률</span>
                    <span className="text-indigo-600">{activeProject.progress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        activeProject.progress >= 100
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-indigo-600 to-indigo-400'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, activeProject.progress))}%` }}
                    />
                  </div>
                </div>

                {/* 업무 분류 추가 인라인 폼 */}
                <form
                  onSubmit={handleAddCategory}
                  className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row"
                >
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="새 업무 분류(카테고리) 추가 — 예: 백엔드 API, 프론트엔드 UI, QA 테스트"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="submit"
                    disabled={addingCategory || !newCategory.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    분류 추가
                  </button>
                </form>
              </div>

              {/* 업무 분류별 체크리스트 카드 */}
              {loadingDetail ? (
                <div className="space-y-3">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
                    />
                  ))}
                </div>
              ) : groupedTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center">
                  <Layers className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    등록된 업무 분류가 아직 없습니다.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    위 입력창에서 업무 분류를 먼저 추가한 뒤 세부 체크리스트를 만들어 보세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedTasks.map(({ category, items }) => {
                    const doneCount = items.filter((i) => i.progress === 'complete').length;
                    const inputVal = detailInputs[category] ?? '';

                    return (
                      <div
                        key={category}
                        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-indigo-500" />
                            <h3 className="text-sm font-extrabold text-slate-800">{category}</h3>
                          </div>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 shadow-2xs">
                            {doneCount} / {items.length} 완료
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100 px-5">
                          {items.length === 0 ? (
                            <p className="py-5 text-center text-xs text-slate-400">
                              아직 세부 업무가 없습니다. 아래에서 바로 추가해 보세요.
                            </p>
                          ) : (
                            items.map((item, idx) => {
                              const done = item.progress === 'complete';
                              const key = `${item.task}::${item.taskdetail}`;
                              const busy = togglingKey === key;

                              return (
                                <button
                                  key={`${key}-${idx}`}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleDetail(item)}
                                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:text-indigo-600 disabled:opacity-60"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    {done ? (
                                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                                    ) : (
                                      <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                                    )}
                                    <span
                                      className={`break-words text-sm font-medium ${
                                        done ? 'text-slate-400 line-through' : 'text-slate-800'
                                      }`}
                                    >
                                      {item.taskdetail}
                                    </span>
                                  </div>

                                  <span
                                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      done
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-amber-50 text-amber-700'
                                    }`}
                                  >
                                    {done ? '완료' : '진행 중'}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>

                        {/* 세부 업무 추가 입력 바 */}
                        <div className="border-t border-slate-100 bg-slate-50/40 px-5 py-3">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleAddDetail(category);
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="text"
                              value={inputVal}
                              onChange={(e) =>
                                setDetailInputs((prev) => ({
                                  ...prev,
                                  [category]: e.target.value,
                                }))
                              }
                              placeholder={`'${category}'에 새 세부 업무 추가...`}
                              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                            <button
                              type="submit"
                              disabled={addingDetailTask === category || !inputVal.trim()}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              추가
                            </button>
                          </form>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 첨부파일이 있는 경우 표시 */}
              {detail && detail.files.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Paperclip className="h-4 w-4 text-indigo-500" />
                    프로젝트 첨부파일 ({detail.files.length})
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {detail.files.map((file, idx) => (
                      <li
                        key={`${file}-${idx}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        {file}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* 새 프로젝트 생성 모달 */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">새 팀 프로젝트 생성</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  프로젝트 제목과 함께 참여할 팀원을 선택하세요. (본인은 자동 포함됩니다)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  프로젝트 제목 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  placeholder="예: 2026 사내 그룹웨어 React 고도화"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-indigo-500" />
                    참여 팀원 선택
                  </span>
                  <span className="text-indigo-600">
                    나 + {selectedMembers.length}명 선택됨
                  </span>
                </label>

                <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                  {allMembers.map((member, idx) => {
                    const isMe = member.userId === user?.userId;
                    const checked = isMe || selectedMembers.includes(member.userId);
                    return (
                      <label
                        key={member.userId}
                        className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors ${
                          checked ? 'bg-indigo-50/80' : 'hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            disabled={isMe}
                            checked={checked}
                            onChange={() => toggleMemberSelection(member.userId)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <img
                            src={getMemberAvatarUrl(member, idx)}
                            alt={member.userName}
                            className="h-7 w-7 rounded-full border border-indigo-100 object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/resources/profileimg/human.png';
                            }}
                          />
                          <div>
                            <span className="font-bold text-slate-800">{member.userName}</span>
                            <span className="ml-1.5 text-slate-400">
                              {member.department || '미지정'} · {member.position || ''}
                            </span>
                          </div>
                        </div>
                        {isMe && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            나 (필수)
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              {createError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={creatingProject}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {creatingProject ? '생성 중...' : '프로젝트 생성'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 프로젝트 삭제 확인 모달 */}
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
              &apos;{deleteTarget.title}&apos; 프로젝트를 삭제할까요?
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              모든 업무 분류와 세부 체크리스트가 함께 삭제되며 복구할 수 없습니다.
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
                disabled={deletingProject}
                onClick={handleConfirmDeleteProject}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingProject ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
