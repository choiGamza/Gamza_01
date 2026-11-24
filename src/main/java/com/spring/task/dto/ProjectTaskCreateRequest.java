package com.spring.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProjectTaskCreateRequest(
        @NotBlank(message = "업무 분류명을 입력해 주세요.")
        @Size(max = 200, message = "업무 분류명은 200자 이내로 입력해 주세요.")
        String task
) {
}
