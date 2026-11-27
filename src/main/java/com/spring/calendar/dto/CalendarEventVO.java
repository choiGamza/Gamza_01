package com.spring.calendar.dto;

public record CalendarEventVO(
        String uid,
        Long id,
        String source,
        String scope,
        String department,
        String category,
        String color,
        String title,
        String description,
        String startDate,
        String endDate,
        String startTime,
        String endTime,
        boolean allDay,
        String location,
        String creatorId,
        String creatorName,
        boolean editable
) {
}
