package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_room")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    /** PUBLIC(전사), DEPARTMENT(부서), DIRECT(1:1), GROUP(그룹) */
    @Column(name = "room_type", nullable = false, length = 20)
    private String roomType;

    /** 중복 생성 방지 키 (PUBLIC:ALL, DEPT:개발팀, DM:admin:dev1 등 / GROUP은 null) */
    @Column(name = "room_key", unique = true, length = 120)
    private String roomKey;

    @Column(name = "creator_id", length = 50)
    private String creatorId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.roomType == null || this.roomType.isBlank()) {
            this.roomType = "GROUP";
        }
    }
}
