package com.spring.chatting_room.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatMessageSendRequest(
        String type,

        @NotBlank(message = "메시지 내용을 입력해 주세요.")
        @Size(max = 1000, message = "메시지는 1000자 이내로 입력해 주세요.")
        String content
) {
}
