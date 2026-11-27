package com.spring.chatting_room.dto;

public record ChatRoomMemberVO(
        String userId,
        String userName,
        String department,
        String position,
        String profileimg
) {
}
