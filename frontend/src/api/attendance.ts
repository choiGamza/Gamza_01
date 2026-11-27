import { apiClient } from './client';
import type {
  AdminDailyAttendanceSummary,
  AttendanceMonthlySummary,
  AttendanceRecord,
} from '@/types/attendance';

export async function fetchTodayAttendance(): Promise<AttendanceRecord> {
  const res = await apiClient.get<{ data: AttendanceRecord }>('/api/attendance/today');
  return res.data.data;
}

export async function checkInAttendance(memo?: string): Promise<AttendanceRecord> {
  const res = await apiClient.post<{ data: AttendanceRecord }>('/api/attendance/check-in', {
    memo: memo?.trim() || undefined,
  });
  return res.data.data;
}

export async function checkOutAttendance(memo?: string): Promise<AttendanceRecord> {
  const res = await apiClient.post<{ data: AttendanceRecord }>('/api/attendance/check-out', {
    memo: memo?.trim() || undefined,
  });
  return res.data.data;
}

export async function updateAttendanceMemo(
  workDate: string,
  memo: string,
): Promise<AttendanceRecord> {
  const res = await apiClient.put<{ data: AttendanceRecord }>(
    `/api/attendance/${encodeURIComponent(workDate)}/memo`,
    { memo },
  );
  return res.data.data;
}

export async function resetTodayAttendance(): Promise<void> {
  await apiClient.delete('/api/attendance/today');
}

export async function fetchMonthlyAttendance(
  yearMonth?: string,
): Promise<AttendanceMonthlySummary> {
  const res = await apiClient.get<{ data: AttendanceMonthlySummary }>('/api/attendance/monthly', {
    params: yearMonth ? { yearMonth } : undefined,
  });
  return res.data.data;
}

export async function fetchAdminDailyAttendance(
  date?: string,
  department?: string,
): Promise<AdminDailyAttendanceSummary> {
  const res = await apiClient.get<{ data: AdminDailyAttendanceSummary }>(
    '/api/admin/attendance/daily',
    {
      params: {
        ...(date ? { date } : {}),
        ...(department && department !== 'ALL' ? { department } : {}),
      },
    },
  );
  return res.data.data;
}

export function formatMinutesToKorean(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}분`;
  if (mins === 0) return `${hours}시간`;
  return `${hours}시간 ${mins}분`;
}
