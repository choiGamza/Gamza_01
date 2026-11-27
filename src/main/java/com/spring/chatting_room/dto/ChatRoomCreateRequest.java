package com.spring.chatting_room.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ChatRoomCreateRequest(
        @Size(max = 100, message = "채팅방 이름은 100자 이내로 입력해 주세요.")
        String name,

        @NotEmpty(message = "대화할 멤버를 1명 이상 선택해 주세요.")
        List<String> memberIds
) {
}
