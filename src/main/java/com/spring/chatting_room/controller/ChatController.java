package com.spring.chatting_room.controller;

import com.spring.chatting_room.config.WebSocketAuthHandshakeInterceptor;
import com.spring.chatting_room.model.ChatMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class ChatController {

    private static final Logger logger = LoggerFactory.getLogger(ChatController.class);

    @MessageMapping("/chat.sendMessage/{department}")
    @SendTo("/topic/public/{department}")
    public ChatMessage sendMessage(@DestinationVariable("department") String department,
                                   @Payload ChatMessage chatMessage,
                                   SimpMessageHeaderAccessor headerAccessor) {
        applyAuthenticatedSender(chatMessage, headerAccessor);
        logger.debug("ChatController::sendMessage department={}, sender={}", department, chatMessage.getSender());
        return chatMessage;
    }

    @MessageMapping("/chat.addUser")
    @SendTo("/topic/public")
    public ChatMessage addUser(@Payload ChatMessage chatMessage,
                               SimpMessageHeaderAccessor headerAccessor) {
        String authenticatedUser = applyAuthenticatedSender(chatMessage, headerAccessor);
        Map<String, Object> sessionAttributes = headerAccessor != null ? headerAccessor.getSessionAttributes() : null;
        if (sessionAttributes != null && authenticatedUser != null) {
            sessionAttributes.put(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME, authenticatedUser);
        }
        logger.debug("ChatController::addUser sender={}", chatMessage.getSender());
        return chatMessage;
    }

    @MessageMapping("/chat/{receiver}")
    @SendTo("/topic/messages/{receiver}")
    public ChatMessage send(@DestinationVariable("receiver") String receiver,
                            @Payload ChatMessage chatMessage,
                            SimpMessageHeaderAccessor headerAccessor) {
        String authenticatedUser = applyAuthenticatedSender(chatMessage, headerAccessor);
        Map<String, Object> sessionAttributes = headerAccessor != null ? headerAccessor.getSessionAttributes() : null;
        if (sessionAttributes != null && authenticatedUser != null) {
            sessionAttributes.put(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME, authenticatedUser);
        }
        logger.debug("ChatController::send receiver={}, type={}, sender={}",
                receiver, chatMessage.getType(), chatMessage.getSender());
        return chatMessage;
    }

    private String applyAuthenticatedSender(ChatMessage chatMessage, SimpMessageHeaderAccessor headerAccessor) {
        Map<String, Object> sessionAttributes = headerAccessor != null ? headerAccessor.getSessionAttributes() : null;
        Object sessionUsername = sessionAttributes != null
                ? sessionAttributes.get(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME)
                : null;
        if (sessionUsername instanceof String && !((String) sessionUsername).trim().isEmpty()) {
            String authenticatedName = (String) sessionUsername;
            if (chatMessage != null) {
                chatMessage.setSender(authenticatedName);
            }
            return authenticatedName;
        }
        return chatMessage != null ? chatMessage.getSender() : null;
    }
}
