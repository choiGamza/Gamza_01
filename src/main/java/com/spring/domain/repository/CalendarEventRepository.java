package com.spring.domain.repository;

import com.spring.domain.entity.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    /**
     * 조회 기간 [rangeStart, rangeEnd] 와 하루라도 겹치는 모든 일정 조회
     */
    List<CalendarEvent> findByStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateAscAllDayDescStartTimeAscIdAsc(
            LocalDate rangeEnd, LocalDate rangeStart);
}
