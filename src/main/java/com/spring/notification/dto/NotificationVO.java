package com.spring.notification.dto;

public record NotificationVO(
        Long id,
        String recipientId,
        String type,
        String title,
        String message,
        String link,
        boolean read,
        String createdAt,
        String timeLabel
) {
}
