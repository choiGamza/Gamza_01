import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import {
  applyHoliday,
  calculateHolidayDays,
  fetchMyHolidays,
  getHolidayStatusBadge,
} from '@/api/holiday';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import type { Holiday } from '@/types/holiday';

const HOLIDAY_TYPES = [
  { value: '연차', label: '연차', desc: '일반 유급 휴가 (1일 단위)' },
  { value: '오전반차', label: '오전 반차', desc: '오전 4시간 휴가 (0.5일)' },
  { value: '오후반차', label: '오후 반차', desc: '오후 4시간 휴가 (0.5일)' },
  { value: '병가', label: '병가', desc: '질병·진료 사유 휴가' },
  { value: '경조사', label: '경조사', desc: '결혼·조의 등 경조 휴가' },
  { value: '공가', label: '공가', desc: '예비군·공적 의무 사유' },
];

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function HolidayApplyPage() {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [holidaytype, setHolidaytype] = useState('연차');
  const [startday, setStartday] = useState(today);
  const [endday, setEndday] = useState(today);
  const [content, setContent] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 우측 최근 신청 미리보기
  const [recentHolidays, setRecentHolidays] = useState<Holiday[]>([]);

  const loadRecent = useCallback(async () => {
    try {
      const list = await fetchMyHolidays();
      setRecentHolidays(list.slice(0, 4));
    } catch {
      // 미리보기 로드 실패 시 무시
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  const isHalfDay = holidaytype.includes('반차');

  const handleSelectType = (typeValue: string) => {
    setHolidaytype(typeValue);
    // 반차 선택 시 종료일을 시작일과 자동 맞춤
    if (typeValue.includes('반차')) {
      setEndday(startday);
    }
  };

  const handleStartDayChange = (value: string) => {
    setStartday(value);
    if (isHalfDay || !endday || endday < value) {
      setEndday(value);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!startday || !endday) {
      setError('시작일과 종료일을 모두 선택해 주세요.');
      return;
    }
    if (endday < startday) {
      setError('종료일은 시작일보다 빠를 수 없습니다.');
      return;
    }

    setSubmitting(true);
    try {
      await applyHoliday({
        holidaytype,
        startday,
        endday: isHalfDay ? startday : endday,
        content: content.trim(),
      });
      setSuccessMsg(
        `${holidaytype} (${startday}${isHalfDay || startday === endday ? '' : ` ~ ${endday}`}) 신청이 접수되었습니다. 관리자 승인 후 확정됩니다.`,
      );
      setContent('');
      await loadRecent();
    } catch (err) {
      setError(extractErrorMessage(err, '휴가 신청 처리 중 오류가 발생했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const calculatedDays = calculateHolidayDays(holidaytype, startday, isHalfDay ? startday : endday);

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">휴가 신청</h1>
          <p className="mt-1 text-sm text-slate-500">
            휴가 종류와 일정을 선택해 신청하면 관리자의 승인 대기로 자동 등록됩니다.
          </p>
        </div>

        <Link
          to="/userHolidayCheck"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
        >
          내 휴가 조회
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* 성공 / 에러 알림 */}
      {successMsg && (
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <Link
            to="/userHolidayCheck"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-700 underline hover:text-emerald-900"
          >
            신청 내역 확인하기 →
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* 2컬럼 레이아웃: 좌측 신청 폼 / 우측 신청자 요약 + 최근 신청 내역 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 좌측: 휴가 신청서 */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2"
        >
          {/* 1. 휴가 종류 선택 */}
          <div>
            <label className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              휴가 종류 <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {HOLIDAY_TYPES.map((item) => {
                const selected = holidaytype === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleSelectType(item.value)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/70 shadow-xs ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50/70'
                    }`}
                  >
                    <div
                      className={`text-sm font-bold ${
                        selected ? 'text-indigo-700' : 'text-slate-800'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{item.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 기간 선택 */}
          <div>
            <label className="mb-2.5 flex items-center justify-between text-sm font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-indigo-500" />
                휴가 기간 <span className="text-rose-500">*</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-600">
                총 {calculatedDays}
              </span>
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-500">시작일</span>
                <input
                  type="date"
                  required
                  value={startday}
                  onChange={(e) => handleStartDayChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-500">
                  종료일 {isHalfDay && <span className="text-indigo-500">(반차는 당일 고정)</span>}
                </span>
                <input
                  type="date"
                  required
                  min={startday}
                  disabled={isHalfDay}
                  value={isHalfDay ? startday : endday}
                  onChange={(e) => setEndday(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* 3. 휴가 사유 */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <FileText className="h-4 w-4 text-indigo-500" />
              신청 사유 <span className="text-xs font-normal text-slate-400">(선택)</span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="예: 개인 사유로 연차 사용합니다. / 업무 인수인계 완료했습니다."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setHolidaytype('연차');
                setStartday(today);
                setEndday(today);
                setContent('');
                setError(null);
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              초기화
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              <CalendarPlus className="h-4 w-4" />
              {submitting ? '신청 처리 중...' : '휴가 신청하기'}
            </button>
          </div>
        </form>

        {/* 우측: 신청자 정보 + 최근 신청 내역 */}
        <div className="space-y-5">
          {/* 신청자 정보 카드 */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <UserIcon className="h-4 w-4 text-indigo-500" />
              신청자 정보
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-xs font-semibold text-slate-400">성명</dt>
                <dd className="font-bold text-slate-800">{user?.userName || '-'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs font-semibold text-slate-400">소속 부서</dt>
                <dd className="font-semibold text-slate-700">{user?.department || '미지정'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs font-semibold text-slate-400">직급</dt>
                <dd className="font-semibold text-slate-700">{user?.position || '사원'}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                <dt className="text-xs font-semibold text-slate-400">신청 예정 일수</dt>
                <dd className="font-extrabold text-indigo-600">{calculatedDays}</dd>
              </div>
            </dl>
          </section>

          {/* 최근 내 휴가 내역 미리보기 */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Clock className="h-4 w-4 text-indigo-500" />
                최근 신청 내역
              </div>
              <Link
                to="/userHolidayCheck"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                전체 보기
              </Link>
            </div>

            {recentHolidays.length === 0 ? (
              <p className="mt-4 py-4 text-center text-xs text-slate-400">
                최근 신청한 휴가가 없습니다.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {recentHolidays.map((h, idx) => (
                  <li key={`${h.holidaytype}-${h.startday}-${idx}`} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">{h.holidaytype}</span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${getHolidayStatusBadge(
                          h.result,
                        )}`}
                      >
                        {h.result || '대기'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {h.startday}
                      {h.endday && h.endday !== h.startday ? ` ~ ${h.endday}` : ''} (
                      {calculateHolidayDays(h.holidaytype, h.startday, h.endday)})
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
