package com.spring.approval.dto;

public record ApprovalLineVO(
        Long id,
        int stepOrder,
        String approverId,
        String approverName,
        String approverDept,
        String approverPosition,
        String status,
        String comment,
        String actedAt
) {
}
