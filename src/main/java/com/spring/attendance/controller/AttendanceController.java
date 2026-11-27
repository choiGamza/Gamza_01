package com.spring.attendance.controller;

import com.spring.attendance.dto.AdminDailyAttendanceSummaryVO;
import com.spring.attendance.dto.AttendanceMemoRequest;
import com.spring.attendance.dto.AttendanceMonthlySummaryVO;
import com.spring.attendance.dto.AttendanceRecordVO;
import com.spring.attendance.service.AttendanceService;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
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

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;

@Tag(name = "Attendance", description = "근태(출퇴근) 기록·월간 근무 리포트·관리자 전 직원 현황 API")
@RestController
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @Operation(summary = "오늘 내 출퇴근 기록 조회")
    @GetMapping("/api/attendance/today")
    public ApiResponse<AttendanceRecordVO> getToday(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(attendanceService.getToday(user));
    }

    @Operation(summary = "오늘 출근 처리")
    @PostMapping("/api/attendance/check-in")
    public ApiResponse<AttendanceRecordVO> checkIn(
            @Valid @RequestBody(required = false) AttendanceMemoRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        String memo = request != null ? request.memo() : null;
        return ApiResponse.ok("출근 처리되었습니다.", attendanceService.checkIn(user, memo));
    }

    @Operation(summary = "오늘 퇴근 처리")
    @PostMapping("/api/attendance/check-out")
    public ApiResponse<AttendanceRecordVO> checkOut(
            @Valid @RequestBody(required = false) AttendanceMemoRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        String memo = request != null ? request.memo() : null;
        return ApiResponse.ok("퇴근 처리되었습니다.", attendanceService.checkOut(user, memo));
    }

    @Operation(summary = "특정 날짜 근태 메모 수정")
    @PutMapping("/api/attendance/{workDate}/memo")
    public ApiResponse<AttendanceRecordVO> updateMemo(
            @PathVariable("workDate") String workDate,
            @Valid @RequestBody AttendanceMemoRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        LocalDate parsedDate = parseDate(workDate);
        return ApiResponse.ok(
                "근태 메모가 저장되었습니다.",
                attendanceService.updateMemo(user, parsedDate, request.memo()));
    }

    @Operation(summary = "오늘 출퇴근 기록 초기화")
    @DeleteMapping("/api/attendance/today")
    public ApiResponse<Void> resetToday(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        attendanceService.resetToday(user);
        return ApiResponse.okMessage("오늘 출퇴근 기록이 초기화되었습니다.");
    }

    @Operation(summary = "내 월간 근태 리포트 및 주간 누적 근무시간 조회")
    @GetMapping("/api/attendance/monthly")
    public ApiResponse<AttendanceMonthlySummaryVO> getMonthlyReport(
            @RequestParam(value = "yearMonth", required = false) String yearMonth,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        YearMonth ym = parseYearMonth(yearMonth);
        return ApiResponse.ok(attendanceService.getMonthlyReport(user, ym));
    }

    @Operation(summary = "관리자용 전 직원 일일 출근 현황 조회")
    @GetMapping("/api/admin/attendance/daily")
    public ApiResponse<AdminDailyAttendanceSummaryVO> getAdminDailyStatus(
            @RequestParam(value = "date", required = false) String date,
            @RequestParam(value = "department", required = false) String department) {
        LocalDate targetDate = (date != null && !date.isBlank()) ? parseDate(date) : LocalDate.now();
        return ApiResponse.ok(attendanceService.getAdminDailyStatus(targetDate, department));
    }

    private LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException ex) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)");
        }
    }

    private YearMonth parseYearMonth(String value) {
        if (value == null || value.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(value.trim());
        } catch (DateTimeParseException ex) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "조회 월 형식이 올바르지 않습니다. (YYYY-MM)");
        }
    }
}
