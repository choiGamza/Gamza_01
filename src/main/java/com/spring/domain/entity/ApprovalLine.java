package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "approval_line",
        indexes = {
                @Index(name = "idx_approval_line_doc", columnList = "document_id, step_order"),
                @Index(name = "idx_approval_line_approver", columnList = "approver_id, status")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ApprovalLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "step_order", nullable = false)
    private int stepOrder;

    @Column(name = "approver_id", nullable = false, length = 50)
    private String approverId;

    @Column(name = "approver_name", nullable = false, length = 50)
    private String approverName;

    @Column(name = "approver_dept", length = 50)
    private String approverDept;

    @Column(name = "approver_position", length = 50)
    private String approverPosition;

    /** WAITING, APPROVED, REJECTED */
    @Column(nullable = false, length = 20)
    private String status;

    @Column(length = 500)
    private String comment;

    @Column(name = "acted_at")
    private LocalDateTime actedAt;

    @PrePersist
    protected void onCreate() {
        if (this.status == null || this.status.isBlank()) {
            this.status = "WAITING";
        }
    }
}
