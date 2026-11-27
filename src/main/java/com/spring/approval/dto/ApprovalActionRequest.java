package com.spring.approval.dto;

import jakarta.validation.constraints.Size;

public record ApprovalActionRequest(
        @Size(max = 500, message = "의견은 500자 이하로 입력해 주세요.")
        String comment
) {
}
