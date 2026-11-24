package com.spring.task.dto;

import jakarta.validation.constraints.NotBlank;

public record ProjectDetailProgressRequest(
        @NotBlank(message = "업무 분류명이 필요합니다.")
        String task,

        @NotBlank(message = "세부 업무 내용이 필요합니다.")
        String taskdetail,

        @NotBlank(message = "진행 상태(complete/process)가 필요합니다.")
        String progress
) {
}
