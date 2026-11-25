import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  calculateHolidayDays,
  fetchAdminHolidays,
  getHolidayStatusBadge,
  updateHolidayStatus,
} from '@/api/holiday';
import { getMemberAvatarUrl } from '@/api/organization';
import { extractErrorMessage } from '@/api/client';
import type { Holiday, HolidayStatus } from '@/types/holiday';

type FilterTab = '전체' | '대기' | '승인' | '반려';

const FILTER_TABS: FilterTab[] = ['전체', '대기', '승인', '반려'];

export function AdminHolidayPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [filter, setFilter] = useState<FilterTab>('전체');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminHolidays(false);
      setHolidays(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '휴가 신청 목록을 불러오지 못했습니다.'),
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
    const q = keyword.trim().toLowerCase();
    return holidays.filter((h) => {
      if (filter !== '전체' && h.result !== filter) return false;
      if (!q) return true;
      return (
        (h.name ?? '').toLowerCase().includes(q) ||
        (h.id ?? '').toLowerCase().includes(q) ||
        (h.department ?? '').toLowerCase().includes(q) ||
        (h.holidaytype ?? '').toLowerCase().includes(q) ||
        (h.content ?? '').toLowerCase().includes(q)
      );
    });
  }, [holidays, filter, keyword]);

  const handleChangeStatus = async (item: Holiday, nextStatus: HolidayStatus, rowKey: string) => {
    setUpdatingKey(rowKey);
    try {
      await updateHolidayStatus({
        id: item.id,
        holidaytype: item.holidaytype,
        startday: item.startday,
        result: nextStatus,
      });
      setBanner({
        type: 'success',
        text: `${item.name}님의 ${item.holidaytype} (${item.startday}) 신청을 '${nextStatus}' 처리했습니다.`,
      });
      await loadHolidays();
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '휴가 상태 변경에 실패했습니다.'),
      });
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div>
        <div className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
          관리자 전용
        </div>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
          휴가 결재 관리
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          임직원이 신청한 휴가를 한눈에 검토하고 승인 · 반려 또는 대기 상태로 변경할 수 있습니다.
        </p>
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
        <button
          type="button"
          onClick={() => setFilter('전체')}
          className={`rounded-2xl border p-5 text-left shadow-xs transition-all ${
            filter === '전체'
              ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-500/15'
              : 'border-slate-200/80 bg-white hover:border-indigo-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">전체 신청</span>
            <Calendar className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{counts.전체}건</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('대기')}
          className={`rounded-2xl border p-5 text-left shadow-xs transition-all ${
            filter === '대기'
              ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-500/15'
              : 'border-slate-200/80 bg-white hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">결재 대기</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-600">{counts.대기}건</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('승인')}
          className={`rounded-2xl border p-5 text-left shadow-xs transition-all ${
            filter === '승인'
              ? 'border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-500/15'
              : 'border-slate-200/80 bg-white hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">승인 완료</span>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">{counts.승인}건</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('반려')}
          className={`rounded-2xl border p-5 text-left shadow-xs transition-all ${
            filter === '반려'
              ? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-500/15'
              : 'border-slate-200/80 bg-white hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">반려</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-600">{counts.반려}건</div>
        </button>
      </div>

      {/* 필터 & 검색 + 테이블 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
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
                    className={`rounded-full px-1.5 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                    }`}
                  >
                    {counts[tab]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="이름, 부서, 휴가종류, 사유..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
        ) : filteredHolidays.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Calendar className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              조건에 해당하는 휴가 신청 내역이 없습니다.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">신청자</th>
                  <th className="px-5 py-3.5">휴가 종류</th>
                  <th className="px-5 py-3.5">기간 (일수)</th>
                  <th className="px-5 py-3.5">사유</th>
                  <th className="px-5 py-3.5 text-center">상태</th>
                  <th className="px-5 py-3.5 text-right">결재 처리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHolidays.map((item, idx) => {
                  const rowKey = `${item.id}-${item.holidaytype}-${item.startday}-${idx}`;
                  const busy = updatingKey === rowKey;
                  const days = calculateHolidayDays(item.holidaytype, item.startday, item.endday);

                  return (
                    <tr key={rowKey} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={getMemberAvatarUrl({ userId: item.id }, idx)}
                            alt={item.name}
                            className="h-9 w-9 shrink-0 rounded-full border border-indigo-100 object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/resources/profileimg/human.png';
                            }}
                          />
                          <div>
                            <div className="font-bold text-slate-900">
                              {item.name}{' '}
                              <span className="text-xs font-medium text-slate-400">
                                {item.position}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500">
                              {item.department || '미지정'} · @{item.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                          {item.holidaytype}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="text-xs font-semibold text-slate-800">
                          {item.startday}
                          {item.endday && item.endday !== item.startday ? ` ~ ${item.endday}` : ''}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-slate-400">{days}</div>
                      </td>

                      <td className="max-w-[200px] truncate px-5 py-3.5 text-xs text-slate-500">
                        {item.content || '-'}
                      </td>

                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getHolidayStatusBadge(
                            item.result,
                          )}`}
                        >
                          {item.result || '대기'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.result !== '승인' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeStatus(item, '승인', rowKey)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              승인
                            </button>
                          )}
                          {item.result !== '반려' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeStatus(item, '반려', rowKey)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              반려
                            </button>
                          )}
                          {item.result !== '대기' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeStatus(item, '대기', rowKey)}
                              title="대기 상태로 되돌리기"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3 w-3" />
                              대기
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
