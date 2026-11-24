package com.spring.holiday.dto;

import jakarta.validation.constraints.NotBlank;

public record HolidayApplyRequest(
        @NotBlank(message = "휴가 종류를 선택해 주세요.")
        String holidaytype,

        @NotBlank(message = "시작일을 입력해 주세요.")
        String startday,

        @NotBlank(message = "종료일을 입력해 주세요.")
        String endday,

        String content
) {
}
