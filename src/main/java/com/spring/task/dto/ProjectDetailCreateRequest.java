package com.spring.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProjectDetailCreateRequest(
        @NotBlank(message = "업무 분류명을 입력해 주세요.")
        @Size(max = 200)
        String task,

        @NotBlank(message = "세부 업무 내용을 입력해 주세요.")
        @Size(max = 500)
        String taskdetail
) {
}
