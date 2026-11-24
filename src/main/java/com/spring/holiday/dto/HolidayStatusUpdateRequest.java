package com.spring.holiday.dto;

import jakarta.validation.constraints.NotBlank;

public record HolidayStatusUpdateRequest(
        @NotBlank(message = "대상 사용자 아이디가 필요합니다.")
        String id,

        @NotBlank(message = "휴가 종류가 필요합니다.")
        String holidaytype,

        String startday,

        @NotBlank(message = "처리 상태(승인/반려/대기)를 입력해 주세요.")
        String result
) {
}
