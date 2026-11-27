import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Palmtree,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { fetchAdminDailyAttendance, formatMinutesToKorean } from '@/api/attendance';
import { extractErrorMessage } from '@/api/client';
import { fetchDepartments, getMemberAvatarUrl } from '@/api/organization';
import type {
  AdminDailyAttendanceSummary,
  AdminEmployeeAttendance,
  AdminLiveStatus,
} from '@/types/attendance';
import type { Department } from '@/types/organization';

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function getLiveBadge(row: AdminEmployeeAttendance) {
  switch (row.liveStatus) {
    case 'WORKING':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          근무 중
        </span>
      );
    case 'DONE':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          퇴근 완료
        </span>
      );
    case 'LEAVE':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
          <Palmtree className="h-3 w-3" />
          휴가 ({row.holidayType || '연차'})
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          미출근
        </span>
      );
  }
}

function getAttendanceStatusBadge(status: AdminEmployeeAttendance['attendanceStatus']) {
  if (!status) return <span className="text-xs text-slate-300">-</span>;
  if (status === 'LATE') {
    return (
      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
        지각
      </span>
    );
  }
  if (status === 'EARLY_LEAVE') {
    return (
      <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800">
        조퇴
      </span>
    );
  }
  return (
    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
      정상
    </span>
  );
}

export function AdminAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(getTodayStr);
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminLiveStatus>('ALL');
  const [keyword, setKeyword] = useState('');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [summary, setSummary] = useState<AdminDailyAttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetchDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  const loadDaily = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAdminDailyAttendance(selectedDate, selectedDept);
      setSummary(data);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, '전 직원 근태 현황을 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedDept]);

  useEffect(() => {
    void loadDaily();
  }, [loadDaily]);

  const filteredEmployees = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return (summary?.employees ?? []).filter((emp) => {
      if (statusFilter !== 'ALL' && emp.liveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        emp.userName.toLowerCase().includes(q) ||
        emp.userId.toLowerCase().includes(q) ||
        (emp.department || '').toLowerCase().includes(q) ||
        (emp.memo || '').toLowerCase().includes(q)
      );
    });
  }, [summary, statusFilter, keyword]);

  return (
    <div className="space-y-6">
      {/* 상단 헤더 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            전 직원 근태 현황 <span className="text-base font-bold text-indigo-600">(관리자)</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            부서별·일자별 직원 출근 상태(근무 중 · 퇴근 · 휴가 · 미출근 · 지각)를 실시간으로
            확인합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || getTodayStr())}
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs font-bold text-slate-700 shadow-2xs focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate(getTodayStr())}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            오늘
          </button>

          <button
            type="button"
            onClick={() => void loadDaily()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            새로고침
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 실시간 현황 요약 카드 5종 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'ALL'
              ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-100'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>전체 인원</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {summary?.totalEmployees ?? 0}
            <span className="ml-1 text-xs font-semibold text-slate-400">명</span>
          </p>
          <p className="mt-1 text-[11px] font-semibold text-amber-600">
            지각 {summary?.lateCount ?? 0}명 포함
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('WORKING')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'WORKING'
              ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-100'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>근무 중</span>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {summary?.workingCount ?? 0}
            <span className="ml-1 text-xs font-semibold text-emerald-500">명</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">현재 출근 상태</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('DONE')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'DONE'
              ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-100'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-indigo-700">
            <span>퇴근 완료</span>
            <CheckCircle2 className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-indigo-700">
            {summary?.doneCount ?? 0}
            <span className="ml-1 text-xs font-semibold text-indigo-400">명</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">근무 종료</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('LEAVE')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'LEAVE'
              ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-100'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>휴가</span>
            <Palmtree className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-700">
            {summary?.leaveCount ?? 0}
            <span className="ml-1 text-xs font-semibold text-amber-500">명</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">승인된 휴가 기준</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ABSENT')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === 'ABSENT'
              ? 'border-slate-400 bg-slate-100/70 ring-2 ring-slate-200'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>미출근</span>
            <UserX className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-700">
            {summary?.absentCount ?? 0}
            <span className="ml-1 text-xs font-semibold text-slate-400">명</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">출근 기록 없음</p>
        </button>
      </div>

      {/* 필터 바 + 전 직원 테이블 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 md:flex-row md:items-center md:justify-between">
          {/* 부서 필터 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDept('ALL')}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                selectedDept === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              전체 부서
            </button>
            {departments.map((d) => (
              <button
                key={d.department}
                type="button"
                onClick={() => setSelectedDept(d.department)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  selectedDept === d.department
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d.department}
              </button>
            ))}
          </div>

          {/* 검색 */}
          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="이름·아이디·메모 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">직원</th>
                <th className="px-4 py-3">부서 / 직급</th>
                <th className="px-4 py-3">실시간 상태</th>
                <th className="px-4 py-3">근태 구분</th>
                <th className="px-4 py-3">출근 시각</th>
                <th className="px-4 py-3">퇴근 시각</th>
                <th className="px-4 py-3">근무 시간</th>
                <th className="px-5 py-3">메모</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                    전 직원 출근 현황을 불러오는 중...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                    조건에 맞는 직원이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.userId} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={getMemberAvatarUrl(emp)}
                          alt={emp.userName}
                          className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/resources/profileimg/human.png';
                          }}
                        />
                        <div>
                          <p className="text-xs font-extrabold text-slate-800">{emp.userName}</p>
                          <p className="text-[11px] text-slate-400">{emp.userId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{emp.department || '-'}</span>
                      <span className="mx-1 text-slate-300">·</span>
                      <span>{emp.position || '-'}</span>
                    </td>
                    <td className="px-4 py-3.5">{getLiveBadge(emp)}</td>
                    <td className="px-4 py-3.5">{getAttendanceStatusBadge(emp.attendanceStatus)}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-700">
                      {emp.checkInTime || '--:--'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-700">
                      {emp.checkOutTime || '--:--'}
                    </td>
                    <td className="px-4 py-3.5">
                      {emp.workMinutes > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700">
                          <Clock className="h-3.5 w-3.5 text-indigo-400" />
                          {formatMinutesToKorean(emp.workMinutes)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">-</span>
                      )}
                    </td>
                    <td className="max-w-[220px] truncate px-5 py-3.5 text-xs text-slate-500">
                      {emp.memo || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
