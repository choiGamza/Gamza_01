import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Clock, LogIn, LogOut, RotateCcw } from 'lucide-react';
import type { Holiday } from '@/types/holiday';

interface AttendanceRecord {
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
}

interface AttendanceWidgetProps {
  userId?: string;
  holidays: Holiday[];
}

function getTodayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeHHMM(iso: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}시간 ${String(minutes).padStart(2, '0')}분 ${String(seconds).padStart(2, '0')}초`;
}

export function AttendanceWidget({ userId, holidays }: AttendanceWidgetProps) {
  const [now, setNow] = useState(() => new Date());
  const todayKey = getTodayKey(now);
  const storageKey = `gamza_attendance_${userId || 'guest'}_${todayKey}`;

  const [record, setRecord] = useState<AttendanceRecord>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as AttendanceRecord;
        if (parsed.date === todayKey) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return { date: todayKey, checkInAt: null, checkOutAt: null };
  });

  // 1초마다 실시간 시계 갱신
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // 사용자/날짜가 바뀌면 로컬 기록 동기화
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as AttendanceRecord;
        if (parsed.date === todayKey) {
          setRecord(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setRecord({ date: todayKey, checkInAt: null, checkOutAt: null });
  }, [storageKey, todayKey]);

  const persistRecord = (next: AttendanceRecord) => {
    setRecord(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleCheckIn = () => {
    persistRecord({
      date: todayKey,
      checkInAt: new Date().toISOString(),
      checkOutAt: null,
    });
  };

  const handleCheckOut = () => {
    if (!record.checkInAt) return;
    persistRecord({
      ...record,
      checkOutAt: new Date().toISOString(),
    });
  };

  const handleReset = () => {
    persistRecord({ date: todayKey, checkInAt: null, checkOutAt: null });
  };

  const status: 'before' | 'working' | 'done' = !record.checkInAt
    ? 'before'
    : !record.checkOutAt
      ? 'working'
      : 'done';

  const elapsedMs = useMemo(() => {
    if (!record.checkInAt) return 0;
    const start = new Date(record.checkInAt).getTime();
    const end = record.checkOutAt ? new Date(record.checkOutAt).getTime() : now.getTime();
    return Math.max(0, end - start);
  }, [record.checkInAt, record.checkOutAt, now]);

  // 8시간(28,800,000ms) 기준 일일 근무 진행률
  const workPercent = Math.min(100, Math.round((elapsedMs / (8 * 60 * 60 * 1000)) * 100));

  const approvedCount = useMemo(
    () => holidays.filter((h) => h.result === '승인').length,
    [holidays],
  );
  const pendingCount = useMemo(
    () => holidays.filter((h) => !h.result || h.result === '대기').length,
    [holidays],
  );

  const dateLabel = now.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });

  const timeLabel = now.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <Clock className="h-[18px] w-[18px] text-indigo-600" />
          <span>근태 · 출퇴근</span>
        </div>

        {status === 'before' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            출근 전
          </span>
        )}
        {status === 'working' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            근무 중
          </span>
        )}
        {status === 'done' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            퇴근 완료
          </span>
        )}
      </div>

      {/* 본문 */}
      <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
        {/* 실시간 시계 */}
        <div className="rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4 py-3.5 text-white shadow-inner">
          <p className="text-[11px] font-medium text-indigo-200">{dateLabel}</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider">{timeLabel}</p>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-300">
            <span>오늘 근무시간</span>
            <span className="font-mono font-bold text-emerald-300">
              {formatDuration(elapsedMs)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${workPercent}%` }}
            />
          </div>
        </div>

        {/* 출근/퇴근 시각 + 액션 버튼 */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
              <p className="text-[11px] font-medium text-slate-400">출근 시각</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-800">
                {formatTimeHHMM(record.checkInAt)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
              <p className="text-[11px] font-medium text-slate-400">퇴근 시각</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-800">
                {formatTimeHHMM(record.checkOutAt)}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {status === 'before' && (
              <button
                type="button"
                onClick={handleCheckIn}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" />
                출근하기
              </button>
            )}
            {status === 'working' && (
              <button
                type="button"
                onClick={handleCheckOut}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-rose-500/20 transition-colors hover:bg-rose-700"
              >
                <LogOut className="h-4 w-4" />
                퇴근하기
              </button>
            )}
            {status === 'done' && (
              <button
                type="button"
                onClick={handleReset}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                오늘 기록 초기화
              </button>
            )}
          </div>
        </div>

        {/* 하단 휴가 요약 */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-500" />
            <span>
              승인 휴가 <strong className="text-slate-800">{approvedCount}</strong>건 · 대기{' '}
              <strong className="text-amber-600">{pendingCount}</strong>건
            </span>
          </div>
          <Link
            to="/userHolidayCheck"
            className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 hover:text-indigo-700"
          >
            내역 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
