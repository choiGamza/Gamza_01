package com.spring.attendance.service;

import com.spring.attendance.dto.*;
import com.spring.domain.entity.Attendance;
import com.spring.domain.entity.Holiday;
import com.spring.domain.entity.Member;
import com.spring.domain.repository.AttendanceRepository;
import com.spring.domain.repository.HolidayRepository;
import com.spring.domain.repository.MemberRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    public static final String STATUS_NORMAL = "NORMAL";
    public static final String STATUS_LATE = "LATE";
    public static final String STATUS_EARLY_LEAVE = "EARLY_LEAVE";

    public static final String STATE_BEFORE = "BEFORE";
    public static final String STATE_WORKING = "WORKING";
    public static final String STATE_DONE = "DONE";

    public static final String LIVE_WORKING = "WORKING";
    public static final String LIVE_DONE = "DONE";
    public static final String LIVE_LEAVE = "LEAVE";
    public static final String LIVE_ABSENT = "ABSENT";

    /** 지각 기준: 09:10 초과 출근 */
    private static final LocalTime LATE_THRESHOLD = LocalTime.of(9, 10);
    /** 조퇴 기준: 17:30 이전 퇴근이면서 근무시간 8시간 미만 */
    private static final LocalTime EARLY_LEAVE_THRESHOLD = LocalTime.of(17, 30);
    private static final int DAILY_STANDARD_MINUTES = 480;
    private static final int WEEKLY_TARGET_MINUTES = 40 * 60;
    private static final int WEEKLY_MAX_MINUTES = 52 * 60;

    private static final DateTimeFormatter HHMM_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final AttendanceRepository attendanceRepository;
    private final MemberRepository memberRepository;
    private final HolidayRepository holidayRepository;

    @Transactional(readOnly = true)
    public AttendanceRecordVO getToday(UserVO user) {
        requireUser(user);
        LocalDate today = LocalDate.now();
        return attendanceRepository.findByUserIdAndWorkDate(user.getUserId(), today)
                .map(this::toRecordVO)
                .orElseGet(() -> emptyRecord(user.getUserId(), today));
    }

    @Transactional
    public AttendanceRecordVO checkIn(UserVO user, String memo) {
        requireUser(user);
        LocalDate today = LocalDate.now();
        if (attendanceRepository.findByUserIdAndWorkDate(user.getUserId(), today).isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 오늘 출근 처리되었습니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        String status = now.toLocalTime().isAfter(LATE_THRESHOLD) ? STATUS_LATE : STATUS_NORMAL;

        Attendance saved = attendanceRepository.save(Attendance.builder()
                .userId(user.getUserId())
                .workDate(today)
                .checkInAt(now)
                .workMinutes(0)
                .status(status)
                .memo(normalizeMemo(memo))
                .build());

        return toRecordVO(saved);
    }

    @Transactional
    public AttendanceRecordVO checkOut(UserVO user, String memo) {
        requireUser(user);
        LocalDate today = LocalDate.now();
        Attendance attendance = attendanceRepository.findByUserIdAndWorkDate(user.getUserId(), today)
                .orElseThrow(() -> new BusinessException(ErrorCode.BAD_REQUEST, "먼저 출근 처리를 진행해 주세요."));

        if (attendance.getCheckOutAt() != null) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 오늘 퇴근 처리되었습니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        int minutes = computeMinutes(attendance.getCheckInAt(), now);

        attendance.setCheckOutAt(now);
        attendance.setWorkMinutes(minutes);

        // 지각이 아닌데 17:30 이전 및 8시간 미만 퇴근이면 조퇴 처리
        if (!STATUS_LATE.equals(attendance.getStatus())
                && now.toLocalTime().isBefore(EARLY_LEAVE_THRESHOLD)
                && minutes < DAILY_STANDARD_MINUTES) {
            attendance.setStatus(STATUS_EARLY_LEAVE);
        }

        if (memo != null && !memo.isBlank()) {
            attendance.setMemo(normalizeMemo(memo));
        }

        return toRecordVO(attendanceRepository.save(attendance));
    }

    @Transactional
    public AttendanceRecordVO updateMemo(UserVO user, LocalDate workDate, String memo) {
        requireUser(user);
        LocalDate targetDate = workDate != null ? workDate : LocalDate.now();
        Attendance attendance = attendanceRepository.findByUserIdAndWorkDate(user.getUserId(), targetDate)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 날짜의 출근 기록이 없습니다."));

        attendance.setMemo(normalizeMemo(memo));
        return toRecordVO(attendanceRepository.save(attendance));
    }

    @Transactional
    public void resetToday(UserVO user) {
        requireUser(user);
        attendanceRepository.deleteByUserIdAndWorkDate(user.getUserId(), LocalDate.now());
    }

    @Transactional(readOnly = true)
    public AttendanceMonthlySummaryVO getMonthlyReport(UserVO user, YearMonth yearMonth) {
        requireUser(user);
        YearMonth targetYm = yearMonth != null ? yearMonth : YearMonth.now();
        LocalDate monthStart = targetYm.atDay(1);
        LocalDate monthEnd = targetYm.atEndOfMonth();

        List<Attendance> monthRows = attendanceRepository
                .findByUserIdAndWorkDateBetweenOrderByWorkDateAsc(user.getUserId(), monthStart, monthEnd);

        List<AttendanceRecordVO> recordVOs = monthRows.stream()
                .map(this::toRecordVO)
                .toList();

        int totalWorkDays = recordVOs.size();
        int completedDays = 0;
        int lateDays = 0;
        int earlyLeaveDays = 0;
        int totalWorkMinutes = 0;

        for (AttendanceRecordVO vo : recordVOs) {
            if (STATE_DONE.equals(vo.workState())) {
                completedDays++;
            }
            if (STATUS_LATE.equals(vo.status())) {
                lateDays++;
            } else if (STATUS_EARLY_LEAVE.equals(vo.status())) {
                earlyLeaveDays++;
            }
            totalWorkMinutes += vo.workMinutes();
        }

        int avgWorkMinutes = totalWorkDays > 0 ? Math.round((float) totalWorkMinutes / totalWorkDays) : 0;

        // 이번 주 (월요일 ~ 일요일) 누적 근무시간 계산 (월 경계 걸침 대응)
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));

        List<Attendance> weekRows = attendanceRepository
                .findByUserIdAndWorkDateBetweenOrderByWorkDateAsc(user.getUserId(), weekStart, weekEnd);
        int weeklyWorkMinutes = weekRows.stream()
                .map(this::toRecordVO)
                .mapToInt(AttendanceRecordVO::workMinutes)
                .sum();

        return new AttendanceMonthlySummaryVO(
                targetYm.toString(),
                totalWorkDays,
                completedDays,
                lateDays,
                earlyLeaveDays,
                totalWorkMinutes,
                avgWorkMinutes,
                weeklyWorkMinutes,
                WEEKLY_TARGET_MINUTES,
                WEEKLY_MAX_MINUTES,
                recordVOs
        );
    }

    @Transactional(readOnly = true)
    public AdminDailyAttendanceSummaryVO getAdminDailyStatus(LocalDate workDate, String department) {
        LocalDate targetDate = workDate != null ? workDate : LocalDate.now();
        String deptFilter = (department != null && !department.isBlank() && !"ALL".equalsIgnoreCase(department))
                ? department.trim()
                : null;

        List<Member> members = deptFilter != null
                ? memberRepository.findAllByDepartmentAndDeleteFlagOrderBySeqAsc(deptFilter, 0)
                : memberRepository.findAllByDeleteFlagOrderBySeqAsc(0);

        Map<String, Attendance> attendanceMap = attendanceRepository.findByWorkDate(targetDate).stream()
                .collect(Collectors.toMap(Attendance::getUserId, Function.identity(), (a, b) -> a));

        Map<String, String> approvedHolidayByUser = findApprovedHolidaysOnDate(targetDate);

        int workingCount = 0;
        int doneCount = 0;
        int leaveCount = 0;
        int absentCount = 0;
        int lateCount = 0;

        List<AdminEmployeeAttendanceVO> rows = new ArrayList<>();
        for (Member m : members) {
            Attendance att = attendanceMap.get(m.getUserId());
            String holidayType = approvedHolidayByUser.get(m.getUserId());

            String liveStatus;
            String attendanceStatus = null;
            String checkInTime = null;
            String checkOutTime = null;
            int workMinutes = 0;
            String memo = null;

            if (att != null && att.getCheckInAt() != null) {
                AttendanceRecordVO vo = toRecordVO(att);
                attendanceStatus = vo.status();
                checkInTime = vo.checkInTime();
                checkOutTime = vo.checkOutTime();
                workMinutes = vo.workMinutes();
                memo = vo.memo();

                if (att.getCheckOutAt() != null) {
                    liveStatus = LIVE_DONE;
                    doneCount++;
                } else {
                    liveStatus = LIVE_WORKING;
                    workingCount++;
                }
                if (STATUS_LATE.equals(att.getStatus())) {
                    lateCount++;
                }
            } else if (holidayType != null) {
                liveStatus = LIVE_LEAVE;
                leaveCount++;
            } else {
                liveStatus = LIVE_ABSENT;
                absentCount++;
            }

            rows.add(new AdminEmployeeAttendanceVO(
                    m.getUserId(),
                    m.getUserName(),
                    m.getDepartment(),
                    m.getPosition(),
                    m.getProfileimg(),
                    targetDate.toString(),
                    liveStatus,
                    attendanceStatus,
                    checkInTime,
                    checkOutTime,
                    workMinutes,
                    holidayType,
                    memo
            ));
        }

        // 근무 중 -> 휴가 -> 퇴근 완료 -> 미출근 순으로 보기 좋게 정렬
        rows.sort(Comparator.comparingInt(r -> liveStatusOrder(r.liveStatus())));

        return new AdminDailyAttendanceSummaryVO(
                targetDate.toString(),
                members.size(),
                workingCount,
                doneCount,
                leaveCount,
                absentCount,
                lateCount,
                rows
        );
    }

    private Map<String, String> findApprovedHolidaysOnDate(LocalDate targetDate) {
        String dateStr = targetDate.toString();
        Map<String, String> map = new HashMap<>();
        List<Holiday> approved = holidayRepository.findByResultOrderByStartdayDescSeqDesc("승인");
        for (Holiday h : approved) {
            if (h.getStartday() != null && h.getEndday() != null
                    && dateStr.compareTo(h.getStartday()) >= 0
                    && dateStr.compareTo(h.getEndday()) <= 0) {
                map.putIfAbsent(h.getUserId(), h.getHolidaytype());
            }
        }
        return map;
    }

    private AttendanceRecordVO toRecordVO(Attendance att) {
        String workState;
        int minutes;
        if (att.getCheckInAt() == null) {
            workState = STATE_BEFORE;
            minutes = 0;
        } else if (att.getCheckOutAt() == null) {
            workState = STATE_WORKING;
            // 오늘 근무 중이면 현재까지 경과 분을 실시간 계산
            minutes = att.getWorkDate().equals(LocalDate.now())
                    ? computeMinutes(att.getCheckInAt(), LocalDateTime.now())
                    : att.getWorkMinutes();
        } else {
            workState = STATE_DONE;
            minutes = att.getWorkMinutes() > 0
                    ? att.getWorkMinutes()
                    : computeMinutes(att.getCheckInAt(), att.getCheckOutAt());
        }

        return new AttendanceRecordVO(
                att.getId(),
                att.getUserId(),
                att.getWorkDate().toString(),
                att.getCheckInAt() != null ? att.getCheckInAt().toString() : null,
                att.getCheckOutAt() != null ? att.getCheckOutAt().toString() : null,
                att.getCheckInAt() != null ? att.getCheckInAt().format(HHMM_FORMATTER) : null,
                att.getCheckOutAt() != null ? att.getCheckOutAt().format(HHMM_FORMATTER) : null,
                minutes,
                att.getStatus(),
                workState,
                att.getMemo()
        );
    }

    private AttendanceRecordVO emptyRecord(String userId, LocalDate workDate) {
        return new AttendanceRecordVO(
                null,
                userId,
                workDate.toString(),
                null,
                null,
                null,
                null,
                0,
                STATUS_NORMAL,
                STATE_BEFORE,
                null
        );
    }

    private int computeMinutes(LocalDateTime start, LocalDateTime end) {
        if (start == null || end == null) {
            return 0;
        }
        long mins = Duration.between(start, end).toMinutes();
        return (int) Math.max(0, mins);
    }

    private String normalizeMemo(String memo) {
        if (memo == null) {
            return null;
        }
        String trimmed = memo.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private int liveStatusOrder(String liveStatus) {
        if (LIVE_WORKING.equals(liveStatus)) return 0;
        if (LIVE_LEAVE.equals(liveStatus)) return 1;
        if (LIVE_DONE.equals(liveStatus)) return 2;
        return 3;
    }

    private void requireUser(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }
}
