import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BellRing,
  Building2,
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  LayoutGrid,
  List,
  Lock,
  MapPin,
  Palmtree,
  Pencil,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  fetchCalendarEvents,
  updateCalendarEvent,
} from '@/api/calendar';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import type {
  CalendarCategory,
  CalendarColor,
  CalendarEvent,
  CalendarEventPayload,
  CalendarScope,
  EditableCalendarScope,
} from '@/types/calendar';

type ViewMode = 'month' | 'agenda';
type ScopeFilter = 'ALL' | CalendarScope;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const COLOR_STYLES: Record<
  CalendarColor,
  { chip: string; dot: string; border: string; badge: string; swatch: string; label: string }
> = {
  indigo: {
    chip: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 hover:bg-indigo-100/80',
    dot: 'bg-indigo-500',
    border: 'border-l-indigo-500',
    badge: 'bg-indigo-100 text-indigo-700',
    swatch: 'bg-indigo-500',
    label: '인디고',
  },
  emerald: {
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/80',
    dot: 'bg-emerald-500',
    border: 'border-l-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700',
    swatch: 'bg-emerald-500',
    label: '에메랄드',
  },
  amber: {
    chip: 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100/80',
    dot: 'bg-amber-500',
    border: 'border-l-amber-500',
    badge: 'bg-amber-100 text-amber-800',
    swatch: 'bg-amber-500',
    label: '앰버',
  },
  rose: {
    chip: 'bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-100/80',
    dot: 'bg-rose-500',
    border: 'border-l-rose-500',
    badge: 'bg-rose-100 text-rose-700',
    swatch: 'bg-rose-500',
    label: '로즈',
  },
  violet: {
    chip: 'bg-violet-50 text-violet-700 border-violet-200/80 hover:bg-violet-100/80',
    dot: 'bg-violet-500',
    border: 'border-l-violet-500',
    badge: 'bg-violet-100 text-violet-700',
    swatch: 'bg-violet-500',
    label: '바이올렛',
  },
  sky: {
    chip: 'bg-sky-50 text-sky-700 border-sky-200/80 hover:bg-sky-100/80',
    dot: 'bg-sky-500',
    border: 'border-l-sky-500',
    badge: 'bg-sky-100 text-sky-700',
    swatch: 'bg-sky-500',
    label: '스카이',
  },
};

const CATEGORY_OPTIONS: { value: Exclude<CalendarCategory, 'HOLIDAY'>; label: string }[] = [
  { value: 'MEETING', label: '회의' },
  { value: 'EVENT', label: '사내 행사' },
  { value: 'DEADLINE', label: '마감' },
  { value: 'PERSONAL', label: '개인' },
  { value: 'ETC', label: '기타' },
];

function getColorStyle(color: string) {
  return COLOR_STYLES[(color as CalendarColor) in COLOR_STYLES ? (color as CalendarColor) : 'indigo'];
}

function getScopeLabel(scope: CalendarScope, department?: string) {
  switch (scope) {
    case 'COMPANY':
      return '전사';
    case 'DEPARTMENT':
      return department ? `부서 · ${department}` : '부서';
    case 'PERSONAL':
      return '개인';
    case 'HOLIDAY':
      return '승인 휴가';
  }
}

function getCategoryLabel(category: string) {
  switch (category) {
    case 'MEETING':
      return '회의';
    case 'EVENT':
      return '사내 행사';
    case 'DEADLINE':
      return '마감';
    case 'PERSONAL':
      return '개인';
    case 'HOLIDAY':
      return '휴가';
    default:
      return '기타';
  }
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatKoreanDateHeader(key: string): string {
  const dt = parseDateKey(key);
  const month = dt.getMonth() + 1;
  const day = dt.getDate();
  const weekday = WEEKDAYS[dt.getDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

function formatTimeRange(event: CalendarEvent): string {
  if (event.allDay) return '종일';
  if (event.startTime && event.endTime) return `${event.startTime} ~ ${event.endTime}`;
  if (event.startTime) return `${event.startTime} ~`;
  return '종일';
}

interface DayCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  dayOfWeek: number;
}

function buildMonthGrid(year: number, monthIndex: number): DayCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const cells: DayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      dateKey: formatDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      dayOfWeek: d.getDay(),
    });
  }
  return cells;
}

interface ModalFormState {
  title: string;
  description: string;
  scope: EditableCalendarScope;
  category: Exclude<CalendarCategory, 'HOLIDAY'>;
  color: CalendarColor;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string;
  endTime: string;
  location: string;
  notifyMembers: boolean;
}

export function CalendarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const initialDateKey = useMemo(() => {
    const param = searchParams.get('date');
    if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
      const parsed = parseDateKey(param);
      if (!Number.isNaN(parsed.getTime())) return param;
    }
    return todayKey;
  }, [searchParams, todayKey]);

  const [viewDate, setViewDate] = useState(() => {
    const dt = parseDateKey(initialDateKey);
    return new Date(dt.getFullYear(), dt.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(initialDateKey);

  useEffect(() => {
    setSelectedDate(initialDateKey);
    const dt = parseDateKey(initialDateKey);
    setViewDate(new Date(dt.getFullYear(), dt.getMonth(), 1));
  }, [initialDateKey]);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('ALL');

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // 일정 등록/수정 모달 상태
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [form, setForm] = useState<ModalFormState>({
    title: '',
    description: '',
    scope: 'DEPARTMENT',
    category: 'MEETING',
    color: 'emerald',
    startDate: todayKey,
    endDate: todayKey,
    allDay: false,
    startTime: '10:00',
    endTime: '11:00',
    location: '',
    notifyMembers: true,
  });

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const monthGrid = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const gridRangeStart = monthGrid[0].dateKey;
  const gridRangeEnd = monthGrid[monthGrid.length - 1].dateKey;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchCalendarEvents(gridRangeStart, gridRangeEnd);
      setEvents(data);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '일정을 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, [gridRangeStart, gridRangeEnd]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  // 범위별 건수 계산 (현재 월에 속한 일정 기준)
  const currentMonthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const scopeCounts = useMemo(() => {
    const counts: Record<ScopeFilter, number> = {
      ALL: 0,
      COMPANY: 0,
      DEPARTMENT: 0,
      PERSONAL: 0,
      HOLIDAY: 0,
    };
    const monthStart = `${currentMonthPrefix}-01`;
    const monthEnd = formatDateKey(new Date(viewYear, viewMonth + 1, 0));

    events.forEach((ev) => {
      if (ev.startDate <= monthEnd && ev.endDate >= monthStart) {
        counts.ALL += 1;
        counts[ev.scope] = (counts[ev.scope] ?? 0) + 1;
      }
    });
    return counts;
  }, [events, currentMonthPrefix, viewYear, viewMonth]);

  const filteredEvents = useMemo(() => {
    if (scopeFilter === 'ALL') return events;
    return events.filter((ev) => ev.scope === scopeFilter);
  }, [events, scopeFilter]);

  // 날짜별 이벤트 맵 (다일 일정 포함)
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const cell of monthGrid) {
      map[cell.dateKey] = [];
    }
    for (const ev of filteredEvents) {
      for (const cell of monthGrid) {
        if (cell.dateKey >= ev.startDate && cell.dateKey <= ev.endDate) {
          map[cell.dateKey].push(ev);
        }
      }
    }
    return map;
  }, [filteredEvents, monthGrid]);

  const selectedDayEvents = useMemo(() => {
    return filteredEvents.filter(
      (ev) => selectedDate >= ev.startDate && selectedDate <= ev.endDate,
    );
  }, [filteredEvents, selectedDate]);

  // 목록 뷰용 현재 월 일정
  const monthAgendaEvents = useMemo(() => {
    const monthStart = `${currentMonthPrefix}-01`;
    const monthEnd = formatDateKey(new Date(viewYear, viewMonth + 1, 0));
    return filteredEvents.filter((ev) => ev.startDate <= monthEnd && ev.endDate >= monthStart);
  }, [filteredEvents, currentMonthPrefix, viewYear, viewMonth]);

  // 다가오는 일정 (오늘 이후 최대 6건)
  const upcomingEvents = useMemo(() => {
    return filteredEvents.filter((ev) => ev.endDate >= todayKey).slice(0, 6);
  }, [filteredEvents, todayKey]);

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(todayKey);
  };

  const openCreateModal = (dateStr?: string) => {
    const targetDate = dateStr || selectedDate || todayKey;
    setEditingEvent(null);
    setModalError('');
    setForm({
      title: '',
      description: '',
      scope: 'DEPARTMENT',
      category: 'MEETING',
      color: 'emerald',
      startDate: targetDate,
      endDate: targetDate,
      allDay: false,
      startTime: '10:00',
      endTime: '11:00',
      location: '',
      notifyMembers: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    if (!ev.editable || ev.id == null) return;
    setEditingEvent(ev);
    setModalError('');
    setForm({
      title: ev.title,
      description: ev.description || '',
      scope: (ev.scope === 'HOLIDAY' ? 'DEPARTMENT' : ev.scope) as EditableCalendarScope,
      category: (ev.category === 'HOLIDAY' ? 'ETC' : ev.category) as Exclude<
        CalendarCategory,
        'HOLIDAY'
      >,
      color: ((ev.color as CalendarColor) in COLOR_STYLES
        ? ev.color
        : 'indigo') as CalendarColor,
      startDate: ev.startDate,
      endDate: ev.endDate,
      allDay: ev.allDay,
      startTime: ev.startTime || '10:00',
      endTime: ev.endTime || '11:00',
      location: ev.location || '',
      notifyMembers: false,
    });
    setModalOpen(true);
  };

  const handleScopeChange = (nextScope: EditableCalendarScope) => {
    setForm((prev) => {
      const defaultColor: CalendarColor =
        nextScope === 'COMPANY' ? 'indigo' : nextScope === 'DEPARTMENT' ? 'emerald' : 'sky';
      return {
        ...prev,
        scope: nextScope,
        color: editingEvent ? prev.color : defaultColor,
        notifyMembers: nextScope === 'PERSONAL' ? false : prev.notifyMembers,
      };
    });
  };

  const handleSubmitModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setModalError('일정 제목을 입력해 주세요.');
      return;
    }
    if (form.endDate < form.startDate) {
      setModalError('종료일은 시작일보다 빠를 수 없습니다.');
      return;
    }

    const payload: CalendarEventPayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      scope: form.scope,
      category: form.category,
      color: form.color,
      startDate: form.startDate,
      endDate: form.endDate,
      allDay: form.allDay,
      startTime: form.allDay ? undefined : form.startTime,
      endTime: form.allDay ? undefined : form.endTime,
      location: form.location.trim(),
      notifyMembers: !editingEvent && form.scope !== 'PERSONAL' ? form.notifyMembers : false,
    };

    setSubmitting(true);
    setModalError('');
    try {
      if (editingEvent && editingEvent.id != null) {
        await updateCalendarEvent(editingEvent.id, payload);
        showToast('일정이 수정되었습니다.');
      } else {
        await createCalendarEvent(payload);
        showToast(
          payload.notifyMembers
            ? '일정이 등록되었고 구성원에게 실시간 알림을 발송했습니다.'
            : '새 일정이 등록되었습니다.',
        );
      }
      setSelectedDate(payload.startDate);
      setModalOpen(false);
      await loadEvents();
    } catch (err) {
      setModalError(extractErrorMessage(err, '일정 저장 중 오류가 발생했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (ev: CalendarEvent) => {
    if (!ev.editable || ev.id == null) return;
    if (!window.confirm(`'${ev.title}' 일정을 삭제하시겠습니까?`)) return;

    try {
      await deleteCalendarEvent(ev.id);
      if (editingEvent?.id === ev.id) {
        setModalOpen(false);
      }
      showToast('일정이 삭제되었습니다.');
      await loadEvents();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '일정 삭제 중 오류가 발생했습니다.'));
    }
  };

  const filterButtons: { id: ScopeFilter; label: string; dotClass: string }[] = [
    { id: 'ALL', label: '전체', dotClass: 'bg-slate-500' },
    { id: 'COMPANY', label: '전사', dotClass: 'bg-indigo-500' },
    { id: 'DEPARTMENT', label: '부서', dotClass: 'bg-emerald-500' },
    { id: 'PERSONAL', label: '개인', dotClass: 'bg-sky-500' },
    { id: 'HOLIDAY', label: '팀원 휴가', dotClass: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-5">
      {/* 상단 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/25">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">공유 캘린더</h1>
              <p className="text-xs text-slate-500">
                전사·부서·개인 일정과 승인된 팀원 휴가를 한눈에 확인하고 공유합니다.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(selectedDate)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>일정 등록</span>
        </button>
      </div>

      {/* 안내 / 에러 배너 */}
      {toastMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="text-emerald-500 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* 툴바: 월 네비게이션 + 필터 칩 + 뷰 모드 */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="이전 달"
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-indigo-600"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[116px] px-2 text-center text-sm font-bold text-slate-800">
              {viewYear}년 {viewMonth + 1}월
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="다음 달"
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-indigo-600"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleGoToday}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
          >
            오늘
          </button>
        </div>

        {/* 범위 필터 칩 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = scopeFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setScopeFilter(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-white' : btn.dotClass}`}
                />
                <span>{btn.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {scopeCounts[btn.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* 뷰 전환 */}
        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-0.5 lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'month'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>월간</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'agenda'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>목록</span>
          </button>
        </div>
      </div>

      {/* 메인 2컬럼 레이아웃 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        {/* 좌측: 월간 그리드 또는 일정 목록 */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {viewMode === 'month' ? (
            <>
              {/* 요일 헤더 */}
              <div className="grid grid-cols-7 border-b border-slate-200/80 bg-slate-50/80">
                {WEEKDAYS.map((day, idx) => (
                  <div
                    key={day}
                    className={`py-2.5 text-center text-xs font-bold ${
                      idx === 0
                        ? 'text-rose-500'
                        : idx === 6
                          ? 'text-sky-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* 6주 x 7일 셀 */}
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {monthGrid.map((cell) => {
                  const dayEvents = eventsByDate[cell.dateKey] ?? [];
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDate;
                  const visibleEvents = dayEvents.slice(0, 3);
                  const hiddenCount = Math.max(0, dayEvents.length - 3);

                  return (
                    <div
                      key={cell.dateKey}
                      onClick={() => setSelectedDate(cell.dateKey)}
                      onDoubleClick={() => openCreateModal(cell.dateKey)}
                      className={`group relative flex min-h-[112px] cursor-pointer flex-col p-1.5 transition-colors sm:min-h-[124px] sm:p-2 ${
                        !cell.inCurrentMonth ? 'bg-slate-50/60' : 'bg-white hover:bg-slate-50/60'
                      } ${isSelected ? 'bg-indigo-50/35 ring-2 ring-inset ring-indigo-500/80' : ''}`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : !cell.inCurrentMonth
                                ? 'text-slate-300'
                                : cell.dayOfWeek === 0
                                  ? 'text-rose-500'
                                  : cell.dayOfWeek === 6
                                    ? 'text-sky-600'
                                    : 'text-slate-700'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDate(cell.dateKey);
                            openCreateModal(cell.dateKey);
                          }}
                          title={`${cell.dateKey} 일정 추가`}
                          className="rounded-md p-0.5 text-slate-400 opacity-0 transition-opacity hover:bg-indigo-100 hover:text-indigo-600 group-hover:opacity-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col gap-1 overflow-hidden">
                        {visibleEvents.map((ev) => {
                          const style = getColorStyle(ev.color);
                          return (
                            <button
                              key={`${cell.dateKey}-${ev.uid}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(cell.dateKey);
                                if (ev.editable) {
                                  openEditModal(ev);
                                }
                              }}
                              title={`${ev.title} (${formatTimeRange(ev)})`}
                              className={`flex w-full items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] font-semibold transition-colors ${style.chip}`}
                            >
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                              {!ev.allDay && ev.startTime && (
                                <span className="hidden shrink-0 text-[10px] opacity-75 sm:inline">
                                  {ev.startTime}
                                </span>
                              )}
                              <span className="truncate">{ev.title}</span>
                            </button>
                          );
                        })}
                        {hiddenCount > 0 && (
                          <span className="pl-1 text-[10px] font-semibold text-slate-400">
                            +{hiddenCount}건 더보기
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* 목록(Agenda) 뷰 */
            <div className="divide-y divide-slate-100">
              <div className="flex items-center justify-between bg-slate-50/80 px-5 py-3">
                <h2 className="text-sm font-bold text-slate-800">
                  {viewYear}년 {viewMonth + 1}월 일정 목록 ({monthAgendaEvents.length}건)
                </h2>
                <span className="text-xs text-slate-400">시작일 순 정렬</span>
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-slate-400">일정을 불러오는 중...</div>
              ) : monthAgendaEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                  <CalendarIcon className="h-9 w-9 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">이번 달 등록된 일정이 없습니다.</p>
                  <button
                    type="button"
                    onClick={() => openCreateModal(selectedDate)}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>첫 일정 등록하기</span>
                  </button>
                </div>
              ) : (
                monthAgendaEvents.map((ev) => {
                  const style = getColorStyle(ev.color);
                  return (
                    <div
                      key={ev.uid}
                      onClick={() => setSelectedDate(ev.startDate)}
                      className={`flex cursor-pointer flex-col gap-2 border-l-4 px-5 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between ${style.border}`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${style.badge}`}>
                            {getScopeLabel(ev.scope, ev.department)}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {getCategoryLabel(ev.category)}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {ev.startDate === ev.endDate
                              ? formatKoreanDateHeader(ev.startDate)
                              : `${ev.startDate} ~ ${ev.endDate}`}
                          </span>
                          <span className="text-xs text-slate-400">· {formatTimeRange(ev)}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{ev.title}</p>
                        {ev.description && (
                          <p className="line-clamp-1 text-xs text-slate-500">{ev.description}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
                        {ev.location && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
                            <MapPin className="h-3 w-3" />
                            {ev.location}
                          </span>
                        )}
                        {ev.editable && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(ev);
                            }}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            수정
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* 우측 사이드 패널: 선택한 날짜 상세 + 다가오는 일정 */}
        <div className="space-y-5">
          {/* 선택 날짜 상세 카드 */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500">
                  선택한 날짜
                </p>
                <h2 className="text-base font-extrabold text-slate-900">
                  {formatKoreanDateHeader(selectedDate)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal(selectedDate)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>추가</span>
              </button>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-slate-600">등록된 일정이 없습니다.</p>
                <p className="text-[11px] text-slate-400">
                  날짜를 더블클릭하거나 추가 버튼을 눌러 보세요.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDayEvents.map((ev) => {
                  const style = getColorStyle(ev.color);
                  return (
                    <div
                      key={ev.uid}
                      className={`rounded-xl border border-slate-200/80 border-l-4 bg-slate-50/50 p-3 ${style.border}`}
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                          >
                            {ev.scope === 'HOLIDAY' && <Palmtree className="h-3 w-3" />}
                            {ev.scope === 'COMPANY' && <Globe className="h-3 w-3" />}
                            {ev.scope === 'DEPARTMENT' && <Building2 className="h-3 w-3" />}
                            {ev.scope === 'PERSONAL' && <Lock className="h-3 w-3" />}
                            {getScopeLabel(ev.scope, ev.department)}
                          </span>
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/80">
                            {getCategoryLabel(ev.category)}
                          </span>
                        </div>

                        {ev.editable && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(ev)}
                              aria-label="일정 수정"
                              className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-indigo-600"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEvent(ev)}
                              aria-label="일정 삭제"
                              className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>

                      <div className="mt-1.5 space-y-1 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            {ev.startDate !== ev.endDate
                              ? `${ev.startDate} ~ ${ev.endDate} · `
                              : ''}
                            {formatTimeRange(ev)}
                          </span>
                        </div>
                        {ev.location && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{ev.creatorName}</span>
                        </div>
                      </div>

                      {ev.description && (
                        <p className="mt-2 whitespace-pre-wrap rounded-lg bg-white/90 px-2.5 py-2 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200/60">
                          {ev.description}
                        </p>
                      )}

                      {ev.source === 'HOLIDAY' && (
                        <button
                          type="button"
                          onClick={() => navigate('/userHolidayCheck')}
                          className="mt-2 inline-flex items-center text-[11px] font-semibold text-amber-700 hover:underline"
                        >
                          휴가 관리 페이지로 이동 →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 다가오는 일정 요약 */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">다가오는 일정</h2>
              <span className="text-[11px] font-medium text-slate-400">오늘 이후</span>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                예정된 다가오는 일정이 없습니다.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingEvents.map((ev) => {
                  const style = getColorStyle(ev.color);
                  return (
                    <button
                      key={`up-${ev.uid}`}
                      type="button"
                      onClick={() => setSelectedDate(ev.startDate)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-800">{ev.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatKoreanDateHeader(ev.startDate)} · {formatTimeRange(ev)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 일정 등록 / 수정 모달 */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          onClick={() => !submitting && setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {editingEvent ? '일정 수정' : '새 일정 등록'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitModal(e)} className="space-y-4 p-5">
              {modalError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                  {modalError}
                </div>
              )}

              {/* 제목 */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  일정 제목 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="예: 주간 스프린트 회의, 전사 타운홀 미팅"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {/* 공개 범위 */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">공유 범위</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'COMPANY', label: '전사 공용', sub: '모든 직원', icon: Globe },
                      {
                        id: 'DEPARTMENT',
                        label: '부서 공유',
                        sub: user?.department || '소속 부서',
                        icon: Building2,
                      },
                      { id: 'PERSONAL', label: '개인 일정', sub: '나만 보기', icon: Lock },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = form.scope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleScopeChange(opt.id)}
                        className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500/30'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          <Icon className="h-3.5 w-3.5" />
                          <span>{opt.label}</span>
                        </div>
                        <span className="mt-0.5 text-[11px] opacity-75">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 카테고리 + 색상 */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">카테고리</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        category: e.target.value as Exclude<CalendarCategory, 'HOLIDAY'>,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">라벨 색상</label>
                  <div className="flex h-[38px] items-center gap-2">
                    {(Object.keys(COLOR_STYLES) as CalendarColor[]).map((colorKey) => (
                      <button
                        key={colorKey}
                        type="button"
                        title={COLOR_STYLES[colorKey].label}
                        onClick={() => setForm((p) => ({ ...p, color: colorKey }))}
                        className={`h-7 w-7 rounded-full transition-transform ${COLOR_STYLES[colorKey].swatch} ${
                          form.color === colorKey
                            ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* 날짜 및 시간 */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">일시 설정</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.allDay}
                      onChange={(e) => setForm((p) => ({ ...p, allDay: e.target.checked }))}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>종일 일정</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      시작일
                    </label>
                    <input
                      type="date"
                      required
                      value={form.startDate}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          startDate: e.target.value,
                          endDate: p.endDate < e.target.value ? e.target.value : p.endDate,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      종료일
                    </label>
                    <input
                      type="date"
                      required
                      min={form.startDate}
                      value={form.endDate}
                      onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {!form.allDay && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        시작 시간
                      </label>
                      <input
                        type="time"
                        value={form.startTime}
                        onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        종료 시간
                      </label>
                      <input
                        type="time"
                        value={form.endTime}
                        onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 장소 */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">장소 / 회의실</label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.location}
                  onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  placeholder="예: 3층 대회의실, Google Meet"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              {/* 메모 */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">상세 메모</label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="회의 안건이나 준비 사항을 자유롭게 입력하세요."
                  className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              {/* 실시간 알림 연동 체크박스 (신규 전사/부서 일정) */}
              {!editingEvent && form.scope !== 'PERSONAL' && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={form.notifyMembers}
                    onChange={(e) => setForm((p) => ({ ...p, notifyMembers: e.target.checked }))}
                    className="h-4 w-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500"
                  />
                  <BellRing className="h-4 w-4 shrink-0 text-teal-600" />
                  <span className="text-xs font-semibold text-teal-800">
                    {form.scope === 'COMPANY'
                      ? '등록 즉시 전 직원에게 실시간 알림 보내기'
                      : `등록 즉시 ${user?.department || '소속 부서'} 구성원에게 실시간 알림 보내기`}
                  </span>
                </label>
              )}

              {/* 하단 액션 */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  {editingEvent && editingEvent.editable && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteEvent(editingEvent)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>일정 삭제</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {submitting ? '저장 중...' : editingEvent ? '수정 저장' : '일정 등록'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
