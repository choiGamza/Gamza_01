package com.spring.chatting_room.controller;

import com.spring.chatting_room.config.WebSocketAuthHandshakeInterceptor;
import com.spring.chatting_room.dto.ChatMessageSendRequest;
import com.spring.chatting_room.service.ChatRoomService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

import java.util.Map;

/**
 * 멀티 채팅방 STOMP 실시간 메시지 핸들러
 * (기존 ChatController의 무인자 생성자 호환을 유지하기 위해 별도 컨트롤러로 분리)
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatRoomStompController {

    private final ChatRoomService chatRoomService;

    @MessageMapping("/chat.room/{roomId}")
    public void sendRoomMessage(
            @DestinationVariable("roomId") Long roomId,
            @Payload ChatMessageSendRequest request,
            SimpMessageHeaderAccessor headerAccessor) {
        Map<String, Object> attrs = headerAccessor != null ? headerAccessor.getSessionAttributes() : null;
        if (attrs == null) {
            log.warn("WebSocket 세션 속성이 없어 채팅방 메시지 전송을 무시합니다. roomId={}", roomId);
            return;
        }

        Object rawUserId = attrs.get(WebSocketAuthHandshakeInterceptor.ATTR_USER_ID);
        Object rawUsername = attrs.get(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME);
        if (!(rawUserId instanceof String senderId) || senderId.isBlank()) {
            log.warn("인증된 사용자 ID가 없어 채팅방 메시지 전송을 무시합니다. roomId={}", roomId);
            return;
        }

        String senderName = (rawUsername instanceof String name && !name.isBlank()) ? name : senderId;
        if (request == null || request.content() == null || request.content().isBlank()) {
            return;
        }

        try {
            chatRoomService.sendMessage(roomId, senderId, senderName, request.type(), request.content());
        } catch (RuntimeException ex) {
            log.warn("STOMP 채팅방 메시지 전송 실패: roomId={}, senderId={}, reason={}",
                    roomId, senderId, ex.getMessage());
        }
    }
}
