import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  Clock,
  LogIn,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import {
  checkInAttendance,
  checkOutAttendance,
  fetchTodayAttendance,
  resetTodayAttendance,
} from '@/api/attendance';
import { extractErrorMessage } from '@/api/client';
import type { AttendanceRecord } from '@/types/attendance';
import type { Holiday } from '@/types/holiday';

interface AttendanceWidgetProps {
  userId?: string;
  holidays: Holiday[];
}

function formatTimeHHMM(timeStr: string | null, iso: string | null): string {
  if (timeStr) return timeStr;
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
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1초마다 실시간 시계 갱신
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadToday = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await fetchTodayAttendance();
      setRecord(data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '출퇴근 기록을 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  const handleCheckIn = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const saved = await checkInAttendance();
      setRecord(saved);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '출근 처리에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const saved = await checkOutAttendance();
      setRecord(saved);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '퇴근 처리에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await resetTodayAttendance();
      const fresh = await fetchTodayAttendance();
      setRecord(fresh);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '기록 초기화에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const workState = record?.workState ?? 'BEFORE';

  const elapsedMs = useMemo(() => {
    if (!record?.checkInAt) return 0;
    const start = new Date(record.checkInAt).getTime();
    if (Number.isNaN(start)) return (record.workMinutes ?? 0) * 60_000;
    const end = record.checkOutAt ? new Date(record.checkOutAt).getTime() : now.getTime();
    return Math.max(0, end - start);
  }, [record, now]);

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

        <div className="flex items-center gap-1.5">
          {record?.status === 'LATE' && workState !== 'BEFORE' && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">
              지각
            </span>
          )}
          {record?.status === 'EARLY_LEAVE' && workState === 'DONE' && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10.5px] font-bold text-orange-800">
              조퇴
            </span>
          )}
          {workState === 'BEFORE' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              출근 전
            </span>
          )}
          {workState === 'WORKING' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              근무 중
            </span>
          )}
          {workState === 'DONE' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              퇴근 완료
            </span>
          )}
        </div>
      </div>

      {/* 본문 */}
      <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
        {errorMsg && (
          <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{errorMsg}</span>
          </div>
        )}

        {/* 실시간 시계 */}
        <div className="rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4 py-3.5 text-white shadow-inner">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-indigo-200">{dateLabel}</p>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-300">
              DB 실시간 연동
            </span>
          </div>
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
                {loading ? '...' : formatTimeHHMM(record?.checkInTime ?? null, record?.checkInAt ?? null)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
              <p className="text-[11px] font-medium text-slate-400">퇴근 시각</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-800">
                {loading ? '...' : formatTimeHHMM(record?.checkOutTime ?? null, record?.checkOutAt ?? null)}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {workState === 'BEFORE' && (
              <button
                type="button"
                disabled={busy || loading}
                onClick={() => void handleCheckIn()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {busy ? '처리 중...' : '출근하기'}
              </button>
            )}
            {workState === 'WORKING' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCheckOut()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-rose-500/20 transition-colors hover:bg-rose-700 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                {busy ? '처리 중...' : '퇴근하기'}
              </button>
            )}
            {workState === 'DONE' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {busy ? '초기화 중...' : '오늘 기록 초기화'}
              </button>
            )}
          </div>
        </div>

        {/* 하단 휴가 요약 + 근태 리포트 링크 */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-500" />
            <span>
              승인 <strong className="text-slate-800">{approvedCount}</strong> · 대기{' '}
              <strong className="text-amber-600">{pendingCount}</strong>
            </span>
          </div>
          <Link
            to="/userAttendance"
            className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 hover:text-indigo-700"
          >
            근태 리포트 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
