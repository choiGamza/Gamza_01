package com.spring.attendance.dto;

public record AttendanceRecordVO(
        Long id,
        String userId,
        String workDate,
        String checkInAt,
        String checkOutAt,
        String checkInTime,
        String checkOutTime,
        int workMinutes,
        String status,
        String workState,
        String memo
) {
}
