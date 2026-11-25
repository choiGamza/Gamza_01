import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  X,
  XCircle,
} from 'lucide-react';
import {
  calculateHolidayDays,
  cancelMyHoliday,
  fetchMyHolidays,
  getHolidayStatusBadge,
} from '@/api/holiday';
import { extractErrorMessage } from '@/api/client';
import type { Holiday } from '@/types/holiday';

type StatusFilter = '전체' | '대기' | '승인' | '반려';

const STATUS_TABS: StatusFilter[] = ['전체', '대기', '승인', '반려'];

export function HolidayCheckPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('전체');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 취소 확인 모달 상태
  const [cancelTarget, setCancelTarget] = useState<Holiday | null>(null);
  const [canceling, setCanceling] = useState(false);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchMyHolidays();
      setHolidays(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '휴가 내역을 불러오지 못했습니다.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const counts = useMemo(() => {
    return {
      전체: holidays.length,
      대기: holidays.filter((h) => h.result === '대기').length,
      승인: holidays.filter((h) => h.result === '승인').length,
      반려: holidays.filter((h) => h.result === '반려').length,
    };
  }, [holidays]);

  const filteredHolidays = useMemo(() => {
    if (filter === '전체') return holidays;
    return holidays.filter((h) => h.result === filter);
  }, [holidays, filter]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    try {
      await cancelMyHoliday({
        holidaytype: cancelTarget.holidaytype,
        startday: cancelTarget.startday,
      });
      const label = `${cancelTarget.holidaytype} (${cancelTarget.startday})`;
      setCancelTarget(null);
      setBanner({ type: 'success', text: `${label} 신청이 취소되었습니다.` });
      await loadHolidays();
    } catch (err) {
      setCancelTarget(null);
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '휴가 취소에 실패했습니다.'),
      });
    } finally {
      setCanceling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">내 휴가 조회</h1>
          <p className="mt-1 text-sm text-slate-500">
            신청한 휴가의 승인 현황을 확인하고, 결재 대기 중인 신청은 바로 취소할 수 있습니다.
          </p>
        </div>

        <Link
          to="/userHolidayApply"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          새 휴가 신청
        </Link>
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

      {/* 요약 지표 카드 4종 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">전체 신청</span>
            <Calendar className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{counts.전체}건</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">결재 대기</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-600">{counts.대기}건</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">승인 완료</span>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">{counts.승인}건</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">반려</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-600">{counts.반려}건</div>
        </div>
      </div>

      {/* 필터 탭 + 내역 테이블 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                    }`}
                  >
                    {counts[tab]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredHolidays.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Calendar className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              {filter === '전체'
                ? '아직 신청한 휴가 내역이 없습니다.'
                : `'${filter}' 상태의 휴가 내역이 없습니다.`}
            </p>
            {filter === '전체' && (
              <Link
                to="/userHolidayApply"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-100"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                첫 휴가 신청하러 가기
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">휴가 종류</th>
                  <th className="px-6 py-3.5">기간</th>
                  <th className="px-6 py-3.5">일수</th>
                  <th className="px-6 py-3.5">사유</th>
                  <th className="px-6 py-3.5 text-center">결재 상태</th>
                  <th className="px-6 py-3.5 text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHolidays.map((item, idx) => {
                  const isPending = item.result === '대기';
                  const days = calculateHolidayDays(item.holidaytype, item.startday, item.endday);
                  return (
                    <tr
                      key={`${item.holidaytype}-${item.startday}-${idx}`}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                          {item.holidaytype}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-800">
                        {item.startday}
                        {item.endday && item.endday !== item.startday ? ` ~ ${item.endday}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-xs font-bold text-slate-600">
                        {days}
                      </td>
                      <td className="max-w-xs truncate px-6 py-4 text-xs text-slate-500">
                        {item.content || '-'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getHolidayStatusBadge(
                            item.result,
                          )}`}
                        >
                          {item.result || '대기'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isPending ? (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(item)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100"
                          >
                            신청 취소
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">처리 완료</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 취소 확인 모달 */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              휴가 신청을 취소할까요?
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              <strong>{cancelTarget.holidaytype}</strong> ({cancelTarget.startday}
              {cancelTarget.endday && cancelTarget.endday !== cancelTarget.startday
                ? ` ~ ${cancelTarget.endday}`
                : ''}
              ) 신청 내역이 삭제됩니다.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                유지
              </button>
              <button
                type="button"
                disabled={canceling}
                onClick={handleConfirmCancel}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {canceling ? '취소 중...' : '신청 취소'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
