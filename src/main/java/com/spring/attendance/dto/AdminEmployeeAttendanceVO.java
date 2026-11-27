package com.spring.attendance.dto;

public record AdminEmployeeAttendanceVO(
        String userId,
        String userName,
        String department,
        String position,
        String profileimg,
        String workDate,
        String liveStatus,
        String attendanceStatus,
        String checkInTime,
        String checkOutTime,
        int workMinutes,
        String holidayType,
        String memo
) {
}
