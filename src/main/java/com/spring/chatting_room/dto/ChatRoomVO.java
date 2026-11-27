package com.spring.chatting_room.dto;

import java.util.List;

public record ChatRoomVO(
        Long id,
        String name,
        String roomType,
        String creatorId,
        boolean canDelete,
        int memberCount,
        List<ChatRoomMemberVO> members,
        String lastMessage,
        String lastMessageType,
        String lastMessageTime,
        String lastMessageIso
) {
}
