package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "approval_document",
        indexes = {
                @Index(name = "idx_approval_doc_drafter", columnList = "drafter_id"),
                @Index(name = "idx_approval_doc_status", columnList = "status")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ApprovalDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doc_no", nullable = false, unique = true, length = 30)
    private String docNo;

    /** EXPENSE(지출결의서), PROPOSAL(업무품의서), TRIP(외근·출장), GENERAL(일반기안) */
    @Column(name = "doc_type", nullable = false, length = 30)
    private String docType;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "amount")
    private Long amount;

    @Column(name = "start_date", length = 20)
    private String startDate;

    @Column(name = "end_date", length = 20)
    private String endDate;

    @Column(name = "drafter_id", nullable = false, length = 50)
    private String drafterId;

    @Column(name = "drafter_name", nullable = false, length = 50)
    private String drafterName;

    @Column(name = "drafter_dept", length = 50)
    private String drafterDept;

    @Column(name = "drafter_position", length = 50)
    private String drafterPosition;

    /** PENDING, IN_PROGRESS, APPROVED, REJECTED, CANCELED */
    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "current_step", nullable = false)
    private int currentStep;

    @Column(name = "total_steps", nullable = false)
    private int totalSteps;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.updatedAt == null) {
            this.updatedAt = now;
        }
        if (this.status == null || this.status.isBlank()) {
            this.status = "PENDING";
        }
        if (this.currentStep <= 0) {
            this.currentStep = 1;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
