package com.spring.chatting_room.dto;

public record ChatRoomMessageVO(
        Long id,
        Long roomId,
        String senderId,
        String senderName,
        String type,
        String content,
        String createdAt,
        String time
) {
}
