package com.spring.holiday;

import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.holiday.dto.HolidayApplyRequest;
import com.spring.holiday.dto.HolidayCancelRequest;
import com.spring.holiday.dto.HolidayStatusUpdateRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "Holiday", description = "휴가 신청 · 조회 · 취소 · 관리자 승인/반려 API")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class HolidayController {

    private final HolidayService holidayService;

    @Operation(summary = "내 휴가 신청 내역 조회")
    @GetMapping("/holidays/me")
    public Map<String, Object> myHolidays(@AuthenticationPrincipal SessionUserPrincipal principal,
                                          HttpSession session) {
        return Map.of("data", holidayService.getMyHolidays(SecuritySessionHelper.resolveUser(principal, session)));
    }

    @Operation(summary = "휴가 신청")
    @PostMapping("/holidays")
    public Map<String, Object> applyHoliday(@Valid @RequestBody HolidayApplyRequest req,
                                            @AuthenticationPrincipal SessionUserPrincipal principal,
                                            HttpSession session) {
        holidayService.applyHoliday(req, SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "대기 중인 내 휴가 신청 취소")
    @DeleteMapping("/holidays")
    public Map<String, Object> cancelHoliday(@Valid @RequestBody HolidayCancelRequest req,
                                             @AuthenticationPrincipal SessionUserPrincipal principal,
                                             HttpSession session) {
        holidayService.cancelMyHoliday(
                req.holidaytype(), req.startday(), SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "전체/대기 휴가 목록 조회 (관리자)")
    @GetMapping("/admin/holidays")
    public Map<String, Object> adminHolidays(
            @RequestParam(value = "pendingOnly", required = false, defaultValue = "false") boolean pendingOnly) {
        return Map.of("data", holidayService.getAdminHolidays(pendingOnly));
    }

    @Operation(summary = "휴가 승인/반려/대기 상태 변경 (관리자)")
    @PutMapping("/admin/holidays/status")
    public Map<String, Object> updateStatus(@Valid @RequestBody HolidayStatusUpdateRequest req) {
        holidayService.updateHolidayStatus(req.id(), req.holidaytype(), req.startday(), req.result());
        return Map.of("Success", "true");
    }
}
