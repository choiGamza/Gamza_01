import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchCalendarEvents } from '@/api/calendar';
import type { CalendarEvent } from '@/types/calendar';
import type { Holiday } from '@/types/holiday';

interface MiniCalendarWidgetProps {
  holidays?: Holiday[];
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const DOT_COLOR_MAP: Record<string, string> = {
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
};

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayDateKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function getEventDotColor(color?: string): string {
  if (!color) return 'bg-indigo-500';
  return DOT_COLOR_MAP[color] ?? 'bg-indigo-500';
}

export function MiniCalendarWidget({ holidays = [] }: MiniCalendarWidgetProps) {
  const navigate = useNavigate();
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const initialNow = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(initialNow.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialNow.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // 보고 있는 달의 공유 캘린더 일정(+승인 휴가) 실시간 연동
  useEffect(() => {
    let active = true;
    const start = toDateKey(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
    const end = toDateKey(viewYear, viewMonth, lastDay);

    fetchCalendarEvents(start, end)
      .then((data) => {
        if (active) setEvents(data);
      })
      .catch(() => {
        if (active) setEvents([]);
      });

    return () => {
      active = false;
    };
  }, [viewYear, viewMonth]);

  // 공유 캘린더 일정 + 본인 대기 휴가를 날짜별로 통합 매핑
  const mergedEvents = useMemo<CalendarEvent[]>(() => {
    const pendingMine: CalendarEvent[] = holidays
      .filter((h) => h.startday && (!h.result || h.result === '대기'))
      .map((h, idx) => ({
        uid: `PENDING-HOLIDAY-${h.startday}-${idx}`,
        id: null,
        source: 'HOLIDAY',
        scope: 'HOLIDAY',
        department: h.department || '',
        category: 'HOLIDAY',
        color: 'amber',
        title: `[${h.holidaytype} · 대기] ${h.name || '내 휴가'}`,
        description: h.content || '',
        startDate: h.startday,
        endDate: h.endday || h.startday,
        startTime: '',
        endTime: '',
        allDay: true,
        location: '',
        creatorId: h.id || '',
        creatorName: h.name || '',
        editable: false,
      }));

    return [...events, ...pendingMine].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [events, holidays]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const monthStart = toDateKey(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const monthEnd = toDateKey(viewYear, viewMonth, daysInMonth);

    for (const ev of mergedEvents) {
      if (!ev.startDate || ev.endDate < monthStart || ev.startDate > monthEnd) continue;
      const clampedStart = ev.startDate < monthStart ? monthStart : ev.startDate;
      const clampedEnd = ev.endDate > monthEnd ? monthEnd : ev.endDate;

      const cursor = new Date(`${clampedStart}T00:00:00`);
      const endDt = new Date(`${clampedEnd}T00:00:00`);
      let guard = 0;
      while (cursor <= endDt && guard < 40) {
        const key = toDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        const arr = map.get(key) ?? [];
        arr.push(ev);
        map.set(key, arr);
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }
    }
    return map;
  }, [mergedEvents, viewYear, viewMonth]);

  // 다가오는 가장 가까운 일정 D-Day 계산
  const nextUpcoming = useMemo(() => {
    const todayStart = new Date(`${todayKey}T00:00:00`).getTime();
    const candidates = mergedEvents
      .filter((ev) => ev.endDate >= todayKey)
      .map((ev) => {
        const targetDate = ev.startDate >= todayKey ? ev.startDate : todayKey;
        const t = new Date(`${targetDate}T00:00:00`).getTime();
        const diffDays = Math.max(0, Math.round((t - todayStart) / (1000 * 60 * 60 * 24)));
        return { event: ev, diffDays };
      })
      .sort((a, b) => a.diffDays - b.diffDays);

    return candidates[0] ?? null;
  }, [mergedEvents, todayKey]);

  // 현재 달력 셀 생성
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string }> = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, key: toDateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayKey);
  };

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  return (
    <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <Link
          to={`/calendar?date=${selectedDate}`}
          className="group flex items-center gap-2 font-bold text-slate-900 transition-colors hover:text-indigo-600"
        >
          <CalendarDays className="h-[18px] w-[18px] text-indigo-600" />
          <span>공유 캘린더</span>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="이전 달"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[82px] text-center text-xs font-bold text-slate-700">
            {viewYear}.{String(viewMonth + 1).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="다음 달"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleGoToday}
            className="ml-1 rounded-md border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
          >
            오늘
          </button>
        </div>
      </div>

      {/* 달력 그리드 */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {/* 요일 헤더 */}
          <div className="grid grid-cols-7 text-center text-[11px] font-bold">
            {WEEKDAYS.map((day, idx) => (
              <div
                key={day}
                className={`py-1 ${
                  idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-sky-500' : 'text-slate-400'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* 날짜 셀 */}
          <div className="mt-1 grid grid-cols-7 gap-y-0.5 text-center">
            {calendarCells.map((cell, idx) => {
              if (cell.day === null) {
                return <div key={cell.key} className="h-8" />;
              }
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDate;
              const dayEvents = eventsByDate.get(cell.key) ?? [];
              const dayOfWeek = idx % 7;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
                  onDoubleClick={() => navigate(`/calendar?date=${cell.key}`)}
                  title={
                    dayEvents.length > 0
                      ? dayEvents.map((e) => e.title).join(', ')
                      : '더블클릭하여 공유 캘린더 열기'
                  }
                  className={`relative mx-auto flex h-8 w-8 flex-col items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    isToday
                      ? 'bg-indigo-600 font-bold text-white shadow-xs'
                      : isSelected
                        ? 'bg-indigo-50 font-bold text-indigo-700 ring-1 ring-indigo-300'
                        : dayOfWeek === 0
                          ? 'text-rose-500 hover:bg-slate-100'
                          : dayOfWeek === 6
                            ? 'text-sky-600 hover:bg-slate-100'
                            : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{cell.day}</span>
                  {dayEvents.length > 0 && (
                    <span className="mt-0.5 flex gap-0.5">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.uid}
                          className={`h-1 w-1 rounded-full ${
                            isToday ? 'bg-amber-300' : getEventDotColor(ev.color)
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 선택한 날짜 일정 프리뷰 + 공유 캘린더 바로가기 */}
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
            {selectedEvents.length > 0 ? (
              <Link
                to={`/calendar?date=${selectedDate}`}
                className="flex min-w-0 items-center gap-1.5 hover:text-indigo-600"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${getEventDotColor(selectedEvents[0].color)}`}
                />
                <span className="truncate font-semibold text-slate-700">
                  {selectedDate.slice(5)} · {selectedEvents[0].title}
                </span>
                {selectedEvents.length > 1 && (
                  <span className="shrink-0 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    +{selectedEvents.length - 1}
                  </span>
                )}
              </Link>
            ) : nextUpcoming ? (
              <Link
                to={`/calendar?date=${nextUpcoming.event.startDate}`}
                className="flex min-w-0 items-center gap-1.5 hover:text-indigo-600"
              >
                <span className="shrink-0 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                  {nextUpcoming.diffDays === 0 ? 'D-Day' : `D-${nextUpcoming.diffDays}`}
                </span>
                <span className="truncate font-medium text-slate-600">
                  {nextUpcoming.event.title}
                </span>
              </Link>
            ) : (
              <span className="text-slate-400">{selectedDate.slice(5)} 등록된 일정 없음</span>
            )}

            <Link
              to={`/calendar?date=${selectedDate}`}
              className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-indigo-600 hover:text-indigo-700"
            >
              전체 보기 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
