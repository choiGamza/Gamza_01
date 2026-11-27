import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  LogIn,
  LogOut,
  Save,
  Timer,
} from 'lucide-react';
import {
  checkInAttendance,
  checkOutAttendance,
  fetchMonthlyAttendance,
  fetchTodayAttendance,
  formatMinutesToKorean,
  updateAttendanceMemo,
} from '@/api/attendance';
import { extractErrorMessage } from '@/api/client';
import { fetchMyHolidays } from '@/api/holiday';
import { useAuth } from '@/context/AuthContext';
import type { AttendanceMonthlySummary, AttendanceRecord } from '@/types/attendance';
import type { Holiday } from '@/types/holiday';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function toYearMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function toDateKey(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function shiftYearMonth(ym: string, deltaMonths: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return toYearMonth(d);
}

function getStatusMeta(record: AttendanceRecord) {
  if (record.workState === 'WORKING') {
    return {
      label: record.status === 'LATE' ? '근무중(지각)' : '근무중',
      badgeClass:
        record.status === 'LATE'
          ? 'bg-amber-100 text-amber-800'
          : 'bg-emerald-100 text-emerald-700',
    };
  }
  if (record.status === 'LATE') {
    return { label: '지각', badgeClass: 'bg-amber-100 text-amber-800' };
  }
  if (record.status === 'EARLY_LEAVE') {
    return { label: '조퇴', badgeClass: 'bg-orange-100 text-orange-800' };
  }
  return { label: '정상', badgeClass: 'bg-indigo-100 text-indigo-700' };
}

export function AttendancePage() {
  const { user } = useAuth();
  const todayKey = useMemo(() => {
    const now = new Date();
    return toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }, []);

  const [yearMonth, setYearMonth] = useState(() => toYearMonth(new Date()));
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [summary, setSummary] = useState<AttendanceMonthlySummary | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // 선택된 날짜 & 메모 편집
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [memoInput, setMemoInput] = useState('');
  const [savingMemo, setSavingMemo] = useState(false);

  const loadAll = useCallback(async (targetYm: string) => {
    setLoading(true);
    try {
      const [todayRes, monthlyRes, holidayRes] = await Promise.all([
        fetchTodayAttendance(),
        fetchMonthlyAttendance(targetYm),
        fetchMyHolidays().catch(() => [] as Holiday[]),
      ]);
      setTodayRecord(todayRes);
      setSummary(monthlyRes);
      setHolidays(holidayRes);
    } catch (err) {
      setMessage({
        type: 'err',
        text: extractErrorMessage(err, '근태 리포트를 불러오지 못했습니다.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(yearMonth);
  }, [yearMonth, loadAll]);

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of summary?.records ?? []) {
      map.set(rec.workDate, rec);
    }
    return map;
  }, [summary]);

  const selectedRecord = recordMap.get(selectedDate) ?? null;

  useEffect(() => {
    setMemoInput(selectedRecord?.memo ?? '');
  }, [selectedDate, selectedRecord?.memo]);

  // 승인된 휴가 날짜 맵
  const approvedHolidayMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of holidays) {
      if (h.result !== '승인' || !h.startday || !h.endday) continue;
      const start = new Date(h.startday);
      const end = new Date(h.endday);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= end && guard < 60) {
        map.set(
          toDateKey(cursor.getFullYear(), cursor.getMonth() + 1, cursor.getDate()),
          h.holidaytype || '휴가',
        );
        cursor.setDate(cursor.getDate() + 1);
        guard++;
      }
    }
    return map;
  }, [holidays]);

  const handleQuickPunch = async (action: 'in' | 'out') => {
    if (actionBusy) return;
    setActionBusy(true);
    setMessage(null);
    try {
      if (action === 'in') {
        await checkInAttendance();
        setMessage({ type: 'ok', text: '출근 처리가 DB에 저장되었습니다.' });
      } else {
        await checkOutAttendance();
        setMessage({ type: 'ok', text: '퇴근 처리가 DB에 저장되었습니다.' });
      }
      await loadAll(yearMonth);
    } catch (err) {
      setMessage({ type: 'err', text: extractErrorMessage(err, '출퇴근 처리에 실패했습니다.') });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveMemo = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || savingMemo) return;
    setSavingMemo(true);
    setMessage(null);
    try {
      await updateAttendanceMemo(selectedDate, memoInput);
      setMessage({ type: 'ok', text: `${selectedDate} 근태 메모가 저장되었습니다.` });
      await loadAll(yearMonth);
    } catch (err) {
      setMessage({ type: 'err', text: extractErrorMessage(err, '메모 저장에 실패했습니다.') });
    } finally {
      setSavingMemo(false);
    }
  };

  // 달력 셀 생성
  const calendarCells = useMemo(() => {
    const [y, m] = yearMonth.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(y, m, 0).getDate();

    const cells: Array<{ dateKey: string | null; day: number | null; weekday: number }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateKey: null, day: null, weekday: i });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const weekday = (startWeekday + d - 1) % 7;
      cells.push({ dateKey: toDateKey(y, m, d), day: d, weekday });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateKey: null, day: null, weekday: cells.length % 7 });
    }
    return cells;
  }, [yearMonth]);

  const [displayYear, displayMonth] = yearMonth.split('-').map(Number);
  const weeklyMinutes = summary?.weeklyWorkMinutes ?? 0;
  const weeklyTarget = summary?.weeklyTargetMinutes ?? 2400;
  const weeklyMax = summary?.weeklyMaxMinutes ?? 3120;
  const weeklyPct = Math.min(100, Math.round((weeklyMinutes / weeklyMax) * 100));
  const targetMarkerPct = Math.round((weeklyTarget / weeklyMax) * 100);
  const remainingMax = Math.max(0, weeklyMax - weeklyMinutes);

  const weeklyBarClass =
    weeklyMinutes >= 48 * 60
      ? 'from-rose-500 to-red-600'
      : weeklyMinutes >= weeklyTarget
        ? 'from-amber-400 to-orange-500'
        : 'from-indigo-500 to-emerald-500';

  const todayState = todayRecord?.workState ?? 'BEFORE';

  return (
    <div className="space-y-6">
      {/* 상단 헤더 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            근태 · 월간 근무 리포트
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.department || '감자 코딩국'} · {user?.userName}님의 출퇴근 이력과 주 52시간 누적
            근무 현황입니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 월 이동 컨트롤 */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setYearMonth((prev) => shiftYearMonth(prev, -1))}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              aria-label="이전 달"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[104px] text-center text-sm font-extrabold text-slate-800">
              {displayYear}년 {displayMonth}월
            </span>
            <button
              type="button"
              onClick={() => setYearMonth((prev) => shiftYearMonth(prev, 1))}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              aria-label="다음 달"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setYearMonth(toYearMonth(new Date()));
              setSelectedDate(todayKey);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            이번 달
          </button>

          {/* 오늘 빠른 출근/퇴근 */}
          {todayState === 'BEFORE' && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void handleQuickPunch('in')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              오늘 출근하기
            </button>
          )}
          {todayState === 'WORKING' && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void handleQuickPunch('out')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-rose-500/25 hover:bg-rose-700 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              오늘 퇴근하기 ({todayRecord?.checkInTime} 출근)
            </button>
          )}
          {todayState === 'DONE' && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700">
              <CheckCircle2 className="h-4 w-4" />
              오늘 퇴근 완료 ({todayRecord?.checkInTime} ~ {todayRecord?.checkOutTime})
            </span>
          )}
        </div>
      </div>

      {/* 안내 배너 */}
      {message && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
            message.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {message.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* KPI 카드 4종 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">이번 달 출근 일수</span>
            <CalendarDays className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {summary?.totalWorkDays ?? 0}
            <span className="ml-1 text-sm font-semibold text-slate-400">일</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            퇴근 완료 {summary?.completedDays ?? 0}일
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">월간 누적 근무시간</span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatMinutesToKorean(summary?.totalWorkMinutes ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{displayMonth}월 전체 합계</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">일 평균 근무시간</span>
            <Timer className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatMinutesToKorean(summary?.avgWorkMinutes ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">소정 근로 기준 8시간</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">지각 · 조퇴 현황</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            <span className="text-amber-600">{summary?.lateDays ?? 0}</span>
            <span className="mx-1.5 text-sm font-semibold text-slate-300">/</span>
            <span className="text-orange-600">{summary?.earlyLeaveDays ?? 0}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">지각(09:10 이후) · 조퇴 건수</p>
        </div>
      </div>

      {/* 주간 52시간 근무시간 게이지 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              이번 주 누적 근무시간 (주 52시간 관리)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              기본 40시간 + 연장 최대 12시간 기준 · 잔여 가능 시간{' '}
              <strong className="text-slate-800">{formatMinutesToKorean(remainingMax)}</strong>
            </p>
          </div>
          <div className="text-right">
            <span className="text-lg font-extrabold text-indigo-600">
              {formatMinutesToKorean(weeklyMinutes)}
            </span>
            <span className="ml-1 text-xs font-semibold text-slate-400">/ 52시간</span>
          </div>
        </div>

        <div className="relative mt-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${weeklyBarClass}`}
            style={{ width: `${weeklyPct}%` }}
          />
          {/* 40시간 기준선 */}
          <div
            className="absolute bottom-0 top-0 w-0.5 bg-slate-700/60"
            style={{ left: `${targetMarkerPct}%` }}
            title="주 기본 근로 40시간"
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-slate-400">
          <span>0시간</span>
          <span className="text-slate-600">기본 40시간</span>
          <span className="text-rose-500">최대 52시간</span>
        </div>
      </section>

      {/* 메인 2단: 좌측 월간 캘린더 + 우측 상세/메모 & 목록 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 월간 근태 캘린더 */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-extrabold text-slate-900">
              {displayYear}년 {displayMonth}월 근태 캘린더
            </h2>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                정상
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                근무중
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                지각
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                휴가
              </span>
            </div>
          </div>

          <div className="p-4">
            <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-bold">
              {WEEKDAYS.map((w, idx) => (
                <div
                  key={w}
                  className={
                    idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-sky-600' : 'text-slate-500'
                  }
                >
                  {w}
                </div>
              ))}
            </div>

            {loading ? (
              <div className="flex h-72 items-center justify-center text-xs text-slate-400">
                달력 데이터를 불러오는 중...
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell, idx) => {
                  if (!cell.dateKey || cell.day == null) {
                    return <div key={`empty-${idx}`} className="h-22 rounded-xl bg-slate-50/50" />;
                  }
                  const rec = recordMap.get(cell.dateKey);
                  const holidayLabel = approvedHolidayMap.get(cell.dateKey);
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDate;
                  const meta = rec ? getStatusMeta(rec) : null;

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateKey!)}
                      className={`flex h-22 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100'
                          : isToday
                            ? 'border-indigo-300 bg-white'
                            : 'border-slate-100 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`text-xs font-extrabold ${
                            isToday
                              ? 'flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] text-white'
                              : cell.weekday === 0
                                ? 'text-rose-500'
                                : cell.weekday === 6
                                  ? 'text-sky-600'
                                  : 'text-slate-700'
                          }`}
                        >
                          {cell.day}
                        </span>
                        {meta && (
                          <span
                            className={`rounded px-1 py-0.5 text-[9px] font-extrabold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        )}
                        {!meta && holidayLabel && (
                          <span className="rounded bg-rose-100 px-1 py-0.5 text-[9px] font-extrabold text-rose-700">
                            {holidayLabel}
                          </span>
                        )}
                      </div>

                      {rec ? (
                        <div className="w-full space-y-0.5 text-[10px]">
                          <p className="truncate font-mono font-bold text-slate-700">
                            {rec.checkInTime || '--:--'}~{rec.checkOutTime || ''}
                          </p>
                          <p className="truncate font-semibold text-slate-400">
                            {formatMinutesToKorean(rec.workMinutes)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-300">-</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 우측: 선택한 날짜 상세/메모 편집 + 최근 근태 이력 */}
        <div className="space-y-5 xl:col-span-5">
          {/* 선택 날짜 상세 & 메모 */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">{selectedDate} 상세 기록</h2>
                <p className="text-[11px] text-slate-400">
                  달력에서 날짜를 클릭해 출퇴근 시각과 메모를 관리할 수 있습니다.
                </p>
              </div>
              {selectedRecord && (
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    getStatusMeta(selectedRecord).badgeClass
                  }`}
                >
                  {getStatusMeta(selectedRecord).label}
                </span>
              )}
            </div>

            {selectedRecord ? (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10.5px] font-semibold text-slate-400">출근</p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-800">
                      {selectedRecord.checkInTime || '--:--'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10.5px] font-semibold text-slate-400">퇴근</p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-800">
                      {selectedRecord.checkOutTime || '--:--'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-indigo-50/70 p-2.5">
                    <p className="text-[10.5px] font-semibold text-indigo-500">근무시간</p>
                    <p className="mt-0.5 text-xs font-extrabold text-indigo-700">
                      {formatMinutesToKorean(selectedRecord.workMinutes)}
                    </p>
                  </div>
                </div>

                <form onSubmit={(e) => void handleSaveMemo(e)} className="space-y-2">
                  <label className="block text-xs font-bold text-slate-600">
                    근태 메모 (재택·외근·사유 등)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={memoInput}
                      onChange={(e) => setMemoInput(e.target.value)}
                      maxLength={255}
                      placeholder="예: 오전 병원 방문 후 출근, 재택근무 등"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <button
                      type="submit"
                      disabled={savingMemo}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingMemo ? '저장 중' : '저장'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center text-xs text-slate-400">
                {approvedHolidayMap.has(selectedDate)
                  ? `승인된 ${approvedHolidayMap.get(selectedDate)} 일정이 있는 날입니다.`
                  : '해당 날짜에 등록된 출퇴근 기록이 없습니다.'}
              </div>
            )}
          </section>

          {/* 이번 달 출퇴근 기록 테이블 */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-sm font-extrabold text-slate-900">
                {displayMonth}월 일자별 기록 ({summary?.records.length ?? 0}건)
              </h2>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {(summary?.records ?? []).length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  이번 달 근태 기록이 아직 없습니다.
                </div>
              ) : (
                [...(summary?.records ?? [])].reverse().map((rec) => {
                  const meta = getStatusMeta(rec);
                  return (
                    <button
                      key={rec.workDate}
                      type="button"
                      onClick={() => setSelectedDate(rec.workDate)}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors ${
                        rec.workDate === selectedDate ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-slate-800">
                            {rec.workDate}
                          </span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        {rec.memo && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">{rec.memo}</p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-mono text-xs font-bold text-slate-700">
                          {rec.checkInTime || '--:--'} ~ {rec.checkOutTime || '근무중'}
                        </p>
                        <p className="text-[11px] font-semibold text-indigo-600">
                          {formatMinutesToKorean(rec.workMinutes)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
