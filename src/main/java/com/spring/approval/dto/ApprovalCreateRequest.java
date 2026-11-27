package com.spring.approval.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ApprovalCreateRequest(
        @NotBlank(message = "문서 유형을 선택해 주세요.")
        String docType,

        @NotBlank(message = "문서 제목을 입력해 주세요.")
        @Size(max = 200, message = "제목은 200자 이하로 입력해 주세요.")
        String title,

        @NotBlank(message = "기안 내용을 입력해 주세요.")
        String content,

        Long amount,

        @Size(max = 20)
        String startDate,

        @Size(max = 20)
        String endDate,

        @NotEmpty(message = "결재자를 최소 1명 이상 지정해 주세요.")
        @Size(max = 5, message = "결재선은 최대 5단계까지 지정할 수 있습니다.")
        List<String> approverIds,

        @Size(max = 10, message = "참조인은 최대 10명까지 지정할 수 있습니다.")
        List<String> referrerIds
) {
}
