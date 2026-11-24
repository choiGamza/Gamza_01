package com.spring.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ProjectCreateRequest(
        @NotBlank(message = "프로젝트 제목을 입력해 주세요.")
        @Size(max = 200, message = "프로젝트 제목은 200자 이내로 입력해 주세요.")
        String title,

        List<String> members
) {
}
