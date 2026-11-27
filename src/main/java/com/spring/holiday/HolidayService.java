package com.spring.holiday;

import com.spring.domain.entity.Holiday;
import com.spring.domain.repository.HolidayRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.holiday.dto.HolidayApplyRequest;
import com.spring.notification.service.NotificationService;
import com.spring.vo.HolidayVO;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class HolidayService {

    private final HolidayRepository holidayRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<HolidayVO> getMyHolidays(UserVO sessionUser) {
        requireLogin(sessionUser);
        return holidayRepository.findByUserIdOrderByStartdayDescSeqDesc(sessionUser.getUserId())
                .stream().map(Holiday::toVO).toList();
    }

    @Transactional(readOnly = true)
    public List<HolidayVO> getAdminHolidays(boolean pendingOnly) {
        List<Holiday> list = pendingOnly
                ? holidayRepository.findByResultOrderByStartdayDescSeqDesc("대기")
                : holidayRepository.findAllByOrderByStartdayDescSeqDesc();
        return list.stream().map(Holiday::toVO).toList();
    }

    @Transactional
    public void applyHoliday(HolidayApplyRequest req, UserVO sessionUser) {
        requireLogin(sessionUser);
        if (req == null || isBlank(req.holidaytype()) || isBlank(req.startday()) || isBlank(req.endday())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "휴가 종류, 시작일, 종료일은 필수 입력입니다.");
        }

        String holidayType = req.holidaytype().trim();
        String startDay = req.startday().trim();
        String endDay = req.endday().trim();

        holidayRepository.save(Holiday.builder()
                .userId(sessionUser.getUserId())
                .name(sessionUser.getUserName())
                .department(isBlank(sessionUser.getDepartment()) ? "미지정" : sessionUser.getDepartment())
                .position(isBlank(sessionUser.getPosition()) ? "사원" : sessionUser.getPosition())
                .holidaytype(holidayType)
                .startday(startDay)
                .endday(endDay)
                .content(req.content() != null ? req.content().trim() : "")
                .result("대기")
                .build());

        String applicantName = !isBlank(sessionUser.getUserName())
                ? sessionUser.getUserName()
                : sessionUser.getUserId();
        notificationService.notifyAdmins(
                sessionUser.getUserId(),
                NotificationService.TYPE_HOLIDAY,
                "새 휴가 결재 요청",
                applicantName + "님이 " + holidayType + " (" + startDay + " ~ " + endDay + ") 휴가를 신청했습니다.",
                "/adminHoliday"
        );
    }

    @Transactional
    public void cancelMyHoliday(String holidaytype, String startday, UserVO sessionUser) {
        requireLogin(sessionUser);
        if (isBlank(holidaytype)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "취소할 휴가 종류가 필요합니다.");
        }
        List<Holiday> targets = isBlank(startday)
                ? holidayRepository.findByUserIdAndHolidaytypeAndResult(
                        sessionUser.getUserId(), holidaytype.trim(), "대기")
                : holidayRepository.findByUserIdAndHolidaytypeAndStartdayAndResult(
                        sessionUser.getUserId(), holidaytype.trim(), startday.trim(), "대기");

        if (targets.isEmpty()) {
            throw new BusinessException(ErrorCode.CONFLICT, "대기 상태의 휴가 신청만 취소할 수 있습니다.");
        }
        holidayRepository.deleteAll(targets);
    }

    @Transactional
    public void updateHolidayStatus(String targetUserId, String holidaytype, String startday, String status) {
        if (isBlank(targetUserId) || isBlank(holidaytype) || isBlank(status)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "대상 사용자, 휴가 종류, 처리 상태를 모두 입력해 주세요.");
        }
        String normalized = status.trim();
        if (!"승인".equals(normalized) && !"반려".equals(normalized) && !"대기".equals(normalized)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "허용되지 않는 상태 값입니다. (승인/반려/대기)");
        }

        List<Holiday> targets = isBlank(startday)
                ? holidayRepository.findByUserIdAndHolidaytype(targetUserId.trim(), holidaytype.trim())
                : holidayRepository.findByUserIdAndHolidaytypeAndStartday(
                        targetUserId.trim(), holidaytype.trim(), startday.trim());

        if (targets.isEmpty()) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "대상 휴가 신청 내역을 찾을 수 없습니다.");
        }
        targets.forEach(h -> h.updateResult(normalized));

        if ("승인".equals(normalized) || "반려".equals(normalized)) {
            String dateLabel = !isBlank(startday) ? " (" + startday.trim() + ")" : "";
            notificationService.notifyUser(
                    targetUserId.trim(),
                    NotificationService.TYPE_HOLIDAY,
                    "휴가 신청 " + normalized,
                    holidaytype.trim() + dateLabel + " 휴가 신청이 " + normalized + "되었습니다.",
                    "/userHolidayCheck"
            );
        }
    }

    private void requireLogin(UserVO sessionUser) {
        if (sessionUser == null || isBlank(sessionUser.getUserId())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
