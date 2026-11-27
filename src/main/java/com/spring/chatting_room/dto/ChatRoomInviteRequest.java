package com.spring.chatting_room.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ChatRoomInviteRequest(
        @NotEmpty(message = "초대할 멤버를 1명 이상 선택해 주세요.")
        List<String> memberIds
) {
}
