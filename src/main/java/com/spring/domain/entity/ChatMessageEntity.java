package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_message", indexes = @Index(name = "idx_chat_message_room_id", columnList = "room_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "sender_id", nullable = false, length = 50)
    private String senderId;

    @Column(name = "sender_name", nullable = false, length = 60)
    private String senderName;

    /** CHAT(일반 메시지), STICKER(원클릭 스티커), IMAGE(이미지 전송), SYSTEM(입장/초대/퇴장 안내) */
    @Column(name = "message_type", nullable = false, length = 20)
    private String messageType;

    @Column(nullable = false, length = 1000)
    private String content;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.messageType == null || this.messageType.isBlank()) {
            this.messageType = "CHAT";
        }
    }
}
