package com.spring.approval.dto;

import java.util.List;

public record ApprovalListResponse(
        List<ApprovalDocumentVO> items,
        BoxCounts counts
) {
    public record BoxCounts(
            int inbox,
            int sent,
            int referenced,
            int completed,
            int all
    ) {
    }
}
