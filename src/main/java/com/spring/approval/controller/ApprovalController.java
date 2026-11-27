package com.spring.approval.controller;

import com.spring.approval.dto.ApprovalActionRequest;
import com.spring.approval.dto.ApprovalCreateRequest;
import com.spring.approval.dto.ApprovalDocumentVO;
import com.spring.approval.dto.ApprovalListResponse;
import com.spring.approval.service.ApprovalService;
import com.spring.global.response.ApiResponse;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Approval", description = "전자결재 기안·다단계 결재선·승인/반려/회수 API")
@RestController
@RequestMapping("/api/approvals")
@RequiredArgsConstructor
public class ApprovalController {

    private final ApprovalService approvalService;

    @Operation(summary = "전자결재 문서함 조회 (inbox / sent / completed / all)")
    @GetMapping
    public ApiResponse<ApprovalListResponse> listDocuments(
            @RequestParam(value = "box", required = false, defaultValue = "all") String box,
            @RequestParam(value = "docType", required = false) String docType,
            @RequestParam(value = "keyword", required = false) String keyword,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.listDocuments(box, docType, keyword, user));
    }

    @Operation(summary = "전자결재 문서 상세 조회")
    @GetMapping("/{id}")
    public ApiResponse<ApprovalDocumentVO> getDocument(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.getDocument(id, user));
    }

    @Operation(summary = "새 전자결재 기안 작성")
    @PostMapping
    public ApiResponse<ApprovalDocumentVO> createDocument(
            @Valid @RequestBody ApprovalCreateRequest req,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.createDocument(req, user));
    }

    @Operation(summary = "결재 승인 (현재 차례 결재자)")
    @PostMapping("/{id}/approve")
    public ApiResponse<ApprovalDocumentVO> approve(
            @PathVariable("id") Long id,
            @Valid @RequestBody(required = false) ApprovalActionRequest req,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.approve(id, req, user));
    }

    @Operation(summary = "결재 반려 (현재 차례 결재자, 반려 사유 필수)")
    @PostMapping("/{id}/reject")
    public ApiResponse<ApprovalDocumentVO> reject(
            @PathVariable("id") Long id,
            @Valid @RequestBody ApprovalActionRequest req,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.reject(id, req, user));
    }

    @Operation(summary = "기안 상신 회수 (결재 진행 전 기안자 본인)")
    @PostMapping("/{id}/cancel")
    public ApiResponse<ApprovalDocumentVO> cancel(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(approvalService.cancel(id, user));
    }

    @Operation(summary = "결재 문서 삭제 (회수/반려 본인 문서 또는 관리자)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteDocument(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        approvalService.deleteDocument(id, user);
        return ApiResponse.okMessage("결재 문서가 삭제되었습니다.");
    }
}
