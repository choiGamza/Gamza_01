import { apiClient } from './client';
import type {
  Holiday,
  HolidayApplyPayload,
  HolidayCancelPayload,
  HolidayStatusUpdatePayload,
} from '@/types/holiday';

/** 내 휴가 신청 내역 조회 */
export async function fetchMyHolidays(): Promise<Holiday[]> {
  const res = await apiClient.get<{ data?: Holiday[] }>('/api/holidays/me');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 휴가 신청 */
export async function applyHoliday(payload: HolidayApplyPayload): Promise<void> {
  await apiClient.post('/api/holidays', payload);
}

/** 대기 중인 내 휴가 신청 취소 */
export async function cancelMyHoliday(payload: HolidayCancelPayload): Promise<void> {
  await apiClient.delete('/api/holidays', { data: payload });
}

/** 관리자 전체/대기 휴가 목록 조회 */
export async function fetchAdminHolidays(pendingOnly = false): Promise<Holiday[]> {
  const res = await apiClient.get<{ data?: Holiday[] }>('/api/admin/holidays', {
    params: { pendingOnly },
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 관리자 휴가 상태 변경 (승인 / 반려 / 대기) */
export async function updateHolidayStatus(payload: HolidayStatusUpdatePayload): Promise<void> {
  await apiClient.put('/api/admin/holidays/status', payload);
}

/** 시작일~종료일 기준 휴가 일수 계산 (반차는 0.5일 표시) */
export function calculateHolidayDays(
  holidaytype: string,
  startday?: string,
  endday?: string,
): string {
  if (holidaytype.includes('반차')) {
    return '0.5일';
  }
  if (!startday || !endday) return '-';
  const start = new Date(`${startday}T00:00:00`);
  const end = new Date(`${endday}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-';
  const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? `${diffDays}일` : '-';
}

/** 휴가 상태 배지 색상 클래스 */
export function getHolidayStatusBadge(status?: string): string {
  switch (status) {
    case '승인':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case '반려':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case '대기':
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}
