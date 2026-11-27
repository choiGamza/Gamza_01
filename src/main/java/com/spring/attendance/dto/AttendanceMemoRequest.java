package com.spring.attendance.dto;

import jakarta.validation.constraints.Size;

public record AttendanceMemoRequest(
        @Size(max = 255, message = "근태 메모는 255자 이내로 입력해 주세요.")
        String memo
) {
}
