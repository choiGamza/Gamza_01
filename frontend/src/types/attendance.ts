export type AttendanceStatus = 'NORMAL' | 'LATE' | 'EARLY_LEAVE';
export type AttendanceWorkState = 'BEFORE' | 'WORKING' | 'DONE';
export type AdminLiveStatus = 'WORKING' | 'DONE' | 'LEAVE' | 'ABSENT';

export interface AttendanceRecord {
  id: number | null;
  userId: string;
  workDate: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInTime: string | null;
  checkOutTime: string | null;
  workMinutes: number;
  status: AttendanceStatus;
  workState: AttendanceWorkState;
  memo: string | null;
}

export interface AttendanceMonthlySummary {
  yearMonth: string;
  totalWorkDays: number;
  completedDays: number;
  lateDays: number;
  earlyLeaveDays: number;
  totalWorkMinutes: number;
  avgWorkMinutes: number;
  weeklyWorkMinutes: number;
  weeklyTargetMinutes: number;
  weeklyMaxMinutes: number;
  records: AttendanceRecord[];
}

export interface AdminEmployeeAttendance {
  userId: string;
  userName: string;
  department: string;
  position: string;
  profileimg: string;
  workDate: string;
  liveStatus: AdminLiveStatus;
  attendanceStatus: AttendanceStatus | null;
  checkInTime: string | null;
  checkOutTime: string | null;
  workMinutes: number;
  holidayType: string | null;
  memo: string | null;
}

export interface AdminDailyAttendanceSummary {
  workDate: string;
  totalEmployees: number;
  workingCount: number;
  doneCount: number;
  leaveCount: number;
  absentCount: number;
  lateCount: number;
  employees: AdminEmployeeAttendance[];
}
