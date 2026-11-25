package com.spring.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaskContentRequest(
        @NotBlank(message = "업무 내용을 입력해 주세요.")
        @Size(max = 500, message = "업무 내용은 500자 이내로 입력해 주세요.")
        String task,

        String color,
        Integer posX,
        Integer posY,
        Integer width,
        Integer height,
        Integer zIndex
) {
}
