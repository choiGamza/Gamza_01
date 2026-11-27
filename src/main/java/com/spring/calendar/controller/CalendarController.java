package com.spring.calendar.controller;

import com.spring.calendar.dto.CalendarEventRequest;
import com.spring.calendar.dto.CalendarEventVO;
import com.spring.calendar.service.CalendarService;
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

import java.util.List;

@Tag(name = "Calendar", description = "전사·부서·개인 공유 캘린더 및 휴가 통합 조회 API")
@RestController
@RequestMapping("/api/calendar/events")
@RequiredArgsConstructor
public class CalendarController {

    private final CalendarService calendarService;

    @Operation(summary = "기간별 공유 캘린더 일정 조회 (전사/부서/개인 + 승인된 휴가 통합)")
    @GetMapping
    public ApiResponse<List<CalendarEventVO>> getEvents(
            @RequestParam(value = "start", required = false) String start,
            @RequestParam(value = "end", required = false) String end,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(calendarService.getEvents(start, end, user));
    }

    @Operation(summary = "공유 캘린더 일정 등록")
    @PostMapping
    public ApiResponse<CalendarEventVO> createEvent(
            @Valid @RequestBody CalendarEventRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(calendarService.createEvent(request, user));
    }

    @Operation(summary = "공유 캘린더 일정 수정 (작성자 또는 관리자)")
    @PutMapping("/{id}")
    public ApiResponse<CalendarEventVO> updateEvent(
            @PathVariable("id") Long id,
            @Valid @RequestBody CalendarEventRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(calendarService.updateEvent(id, request, user));
    }

    @Operation(summary = "공유 캘린더 일정 삭제 (작성자 또는 관리자)")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteEvent(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        calendarService.deleteEvent(id, user);
        return ApiResponse.okMessage("일정이 삭제되었습니다.");
    }
}
