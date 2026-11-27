package com.spring.attendance.dto;

import java.util.List;

public record AttendanceMonthlySummaryVO(
        String yearMonth,
        int totalWorkDays,
        int completedDays,
        int lateDays,
        int earlyLeaveDays,
        int totalWorkMinutes,
        int avgWorkMinutes,
        int weeklyWorkMinutes,
        int weeklyTargetMinutes,
        int weeklyMaxMinutes,
        List<AttendanceRecordVO> records
) {
}
