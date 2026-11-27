package com.spring.approval.dto;

import java.util.List;

public record ApprovalDocumentVO(
        Long id,
        String docNo,
        String docType,
        String docTypeLabel,
        String title,
        String content,
        Long amount,
        String startDate,
        String endDate,
        String drafterId,
        String drafterName,
        String drafterDept,
        String drafterPosition,
        String status,
        String statusLabel,
        int currentStep,
        int totalSteps,
        String currentApproverName,
        String createdAt,
        String completedAt,
        boolean canAct,
        boolean canCancel,
        boolean canDelete,
        List<ApprovalLineVO> lines,
        List<ApprovalReferenceVO> referrers
) {
}
