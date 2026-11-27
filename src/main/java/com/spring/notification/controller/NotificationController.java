package com.spring.notification.controller;

import com.spring.global.response.ApiResponse;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.notification.dto.NotificationListResponse;
import com.spring.notification.dto.NotificationVO;
import com.spring.notification.service.NotificationService;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Notification", description = "실시간 알림 센터 조회·읽음 처리·삭제 API")
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @Operation(summary = "내 알림 목록 및 미확인 건수 조회")
    @GetMapping
    public ApiResponse<NotificationListResponse> getMyNotifications(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(notificationService.getMyNotifications(user));
    }

    @Operation(summary = "단일 알림 읽음 처리")
    @PutMapping("/{id}/read")
    public ApiResponse<NotificationVO> markAsRead(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(notificationService.markAsRead(id, user));
    }

    @Operation(summary = "내 모든 알림 읽음 처리")
    @PutMapping("/read-all")
    public ApiResponse<Void> markAllAsRead(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        notificationService.markAllAsRead(user);
        return ApiResponse.okMessage("모든 알림을 읽음 처리했습니다.");
    }

    @Operation(summary = "단일 알림 삭제")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNotification(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        notificationService.deleteNotification(id, user);
        return ApiResponse.okMessage("알림이 삭제되었습니다.");
    }

    @Operation(summary = "내 알림 전체 비우기")
    @DeleteMapping
    public ApiResponse<Void> clearAll(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        notificationService.clearAll(user);
        return ApiResponse.okMessage("모든 알림이 삭제되었습니다.");
    }
}
