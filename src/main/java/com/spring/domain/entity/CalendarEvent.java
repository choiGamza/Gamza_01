package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 공유 캘린더 일정 엔티티 (전사 / 부서 / 개인)
 */
@Entity
@Table(
        name = "calendar_event",
        indexes = {
                @Index(name = "idx_calendar_date_range", columnList = "start_date, end_date"),
                @Index(name = "idx_calendar_scope_dept", columnList = "scope, department")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class CalendarEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    /** COMPANY(전사), DEPARTMENT(부서), PERSONAL(개인) */
    @Column(nullable = false, length = 20)
    private String scope;

    /** DEPARTMENT 일정일 때 대상 부서명 */
    @Column(length = 50)
    private String department;

    /** MEETING(회의), EVENT(행사), DEADLINE(마감), PERSONAL(개인), ETC(기타) */
    @Column(nullable = false, length = 30)
    private String category;

    /** UI 색상 키: indigo, emerald, amber, rose, violet, sky */
    @Column(nullable = false, length = 20)
    private String color;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "start_time", length = 5)
    private String startTime;

    @Column(name = "end_time", length = 5)
    private String endTime;

    @Column(name = "all_day", nullable = false)
    private boolean allDay;

    @Column(length = 120)
    private String location;

    @Column(name = "creator_id", nullable = false, length = 50)
    private String creatorId;

    @Column(name = "creator_name", nullable = false, length = 50)
    private String creatorName;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.updatedAt == null) {
            this.updatedAt = now;
        }
        if (this.scope == null || this.scope.isBlank()) {
            this.scope = "DEPARTMENT";
        }
        if (this.category == null || this.category.isBlank()) {
            this.category = "MEETING";
        }
        if (this.color == null || this.color.isBlank()) {
            this.color = "indigo";
        }
        if (this.endDate == null) {
            this.endDate = this.startDate;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
