package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "approval_reference",
        indexes = {
                @Index(name = "idx_approval_ref_doc", columnList = "document_id"),
                @Index(name = "idx_approval_ref_user", columnList = "referrer_id")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ApprovalReference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "referrer_id", nullable = false, length = 50)
    private String referrerId;

    @Column(name = "referrer_name", nullable = false, length = 50)
    private String referrerName;

    @Column(name = "referrer_dept", length = 50)
    private String referrerDept;

    @Column(name = "referrer_position", length = 50)
    private String referrerPosition;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
