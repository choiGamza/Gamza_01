package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * 통합 첨부파일 및 이미지 메타데이터 엔티티
 * - targetType: NOTICE(게시글), PROJECT(팀 프로젝트), PROFILE(사원 프로필 사진)
 */
@Entity
@Table(
        name = "uploaded_file",
        indexes = {
                @Index(name = "idx_uploaded_file_target", columnList = "target_type, target_id")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class UploadedFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_type", nullable = false, length = 30)
    private String targetType;

    @Column(name = "target_id", nullable = false, length = 60)
    private String targetId;

    @Column(name = "original_name", nullable = false, length = 255)
    private String originalName;

    @Column(name = "stored_name", nullable = false, unique = true, length = 255)
    private String storedName;

    @Column(name = "content_type", nullable = false, length = 120)
    private String contentType;

    @Column(name = "file_size", nullable = false)
    private long fileSize;

    @Column(name = "uploader_id", nullable = false, length = 50)
    private String uploaderId;

    @Column(name = "uploader_name", nullable = false, length = 50)
    private String uploaderName;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.contentType == null || this.contentType.isBlank()) {
            this.contentType = "application/octet-stream";
        }
    }
}
