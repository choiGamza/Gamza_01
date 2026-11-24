package com.spring.holiday.dto;

import jakarta.validation.constraints.NotBlank;

public record HolidayCancelRequest(
        @NotBlank(message = "취소할 휴가 종류가 필요합니다.")
        String holidaytype,

        String startday
) {
}
