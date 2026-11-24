package com.spring.notice.dto;

import jakarta.validation.constraints.NotBlank;

public record NoticeReplyDeleteRequest(
        String replyid,

        @NotBlank(message = "삭제할 댓글 내용이 필요합니다.")
        String replycontent
) {
}
