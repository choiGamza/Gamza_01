package com.spring.approval.dto;

public record ApprovalReferenceVO(
        Long id,
        String referrerId,
        String referrerName,
        String referrerDept,
        String referrerPosition
) {
}
