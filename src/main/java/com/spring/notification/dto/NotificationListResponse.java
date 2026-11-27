package com.spring.notification.dto;

import java.util.List;

public record NotificationListResponse(
        long unreadCount,
        List<NotificationVO> items
) {
}
