import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Holiday } from '@/types/holiday';

interface MiniCalendarWidgetProps {
  holidays: Holiday[];
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayDateKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function getStatusDotColor(status?: string): string {
  if (status === '승인') return 'bg-emerald-500';
  if (status === '반려') return 'bg-rose-400';
  return 'bg-amber-400';
}

export function MiniCalendarWidget({ holidays }: MiniCalendarWidgetProps) {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const initialNow = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(initialNow.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialNow.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  // 날짜별 휴가 매핑 (startday ~ endday 범위 전부 표시)
  const holidayByDate = useMemo(() => {
    const map = new Map<string, Holiday[]>();
    for (const h of holidays) {
      if (!h.startday) continue;
      const start = new Date(`${h.startday}T00:00:00`);
      const end = new Date(`${(h.endday || h.startday)}T00:00:00`);
      if (Number.isNaN(start.getTime())) continue;
      const safeEnd = Number.isNaN(end.getTime()) || end < start ? start : end;

      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= safeEnd && guard < 60) {
        const key = toDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        const arr = map.get(key) ?? [];
        arr.push(h);
        map.set(key, arr);
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }
    }
    return map;
  }, [holidays]);

  // 다가오는 가장 가까운 휴가 D-Day 계산 (승인 또는 대기)
  const nextUpcoming = useMemo(() => {
    const todayStart = new Date(`${todayKey}T00:00:00`).getTime();
    const candidates = holidays
      .filter((h) => h.startday && h.result !== '반려')
      .map((h) => {
        const t = new Date(`${h.startday}T00:00:00`).getTime();
        const diffDays = Math.round((t - todayStart) / (1000 * 60 * 60 * 24));
        return { holiday: h, diffDays };
      })
      .filter((item) => !Number.isNaN(item.diffDays) && item.diffDays >= 0)
      .sort((a, b) => a.diffDays - b.diffDays);

    return candidates[0] ?? null;
  }, [holidays, todayKey]);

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

  const selectedHolidays = holidayByDate.get(selectedDate) ?? [];

  return (
    <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <CalendarDays className="h-[18px] w-[18px] text-indigo-600" />
          <span>월간 캘린더</span>
        </div>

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
              const dayHolidays = holidayByDate.get(cell.key) ?? [];
              const dayOfWeek = idx % 7;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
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
                  {dayHolidays.length > 0 && (
                    <span className="mt-0.5 flex gap-0.5">
                      {dayHolidays.slice(0, 3).map((h, i) => (
                        <span
                          key={`${h.holidaytype}-${i}`}
                          className={`h-1 w-1 rounded-full ${
                            isToday ? 'bg-amber-300' : getStatusDotColor(h.result)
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

        {/* 선택한 날짜 일정 + 다가오는 휴가 D-Day */}
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
            {selectedHolidays.length > 0 ? (
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${getStatusDotColor(selectedHolidays[0].result)}`}
                />
                <span className="truncate font-semibold text-slate-700">
                  {selectedDate.slice(5)} · {selectedHolidays[0].holidaytype} ({selectedHolidays[0].result || '대기'})
                </span>
              </div>
            ) : nextUpcoming ? (
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                  {nextUpcoming.diffDays === 0 ? 'D-Day' : `D-${nextUpcoming.diffDays}`}
                </span>
                <span className="truncate font-medium text-slate-600">
                  {nextUpcoming.holiday.startday} {nextUpcoming.holiday.holidaytype}
                </span>
              </div>
            ) : (
              <span className="text-slate-400">{selectedDate.slice(5)} 등록된 휴가 일정 없음</span>
            )}

            <Link
              to="/userHolidayApply"
              className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-indigo-600 hover:text-indigo-700"
            >
              신청 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
