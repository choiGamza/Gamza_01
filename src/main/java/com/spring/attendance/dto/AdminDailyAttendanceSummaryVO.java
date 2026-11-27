package com.spring.attendance.dto;

import java.util.List;

public record AdminDailyAttendanceSummaryVO(
        String workDate,
        int totalEmployees,
        int workingCount,
        int doneCount,
        int leaveCount,
        int absentCount,
        int lateCount,
        List<AdminEmployeeAttendanceVO> employees
) {
}
