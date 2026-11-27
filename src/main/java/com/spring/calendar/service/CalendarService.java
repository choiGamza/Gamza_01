package com.spring.calendar.service;

import com.spring.calendar.dto.CalendarEventRequest;
import com.spring.calendar.dto.CalendarEventVO;
import com.spring.domain.entity.CalendarEvent;
import com.spring.domain.entity.Holiday;
import com.spring.domain.repository.CalendarEventRepository;
import com.spring.domain.repository.HolidayRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.notification.service.NotificationService;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class CalendarService {

    private static final Set<String> VALID_SCOPES = Set.of("COMPANY", "DEPARTMENT", "PERSONAL");
    private static final Set<String> VALID_CATEGORIES = Set.of("MEETING", "EVENT", "DEADLINE", "PERSONAL", "ETC");
    private static final Set<String> VALID_COLORS = Set.of("indigo", "emerald", "amber", "rose", "violet", "sky");
    private static final Pattern TIME_PATTERN = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

    private final CalendarEventRepository calendarEventRepository;
    private final HolidayRepository holidayRepository;
    private final NotificationService notificationService;

    /**
     * 조회 기간 내 사용자에게 열람 권한이 있는 일정(전사/부서/개인) + 승인된 팀원 휴가를 통합 반환합니다.
     */
    @Transactional(readOnly = true)
    public List<CalendarEventVO> getEvents(String startParam, String endParam, UserVO user) {
        requireUser(user);
        YearMonth currentMonth = YearMonth.now();
        LocalDate rangeStart = parseDateOrDefault(startParam, currentMonth.atDay(1).minusDays(7));
        LocalDate rangeEnd = parseDateOrDefault(endParam, currentMonth.atEndOfMonth().plusDays(7));
        if (rangeEnd.isBefore(rangeStart)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "종료일은 시작일보다 빠를 수 없습니다.");
        }

        boolean admin = isAdmin(user);
        List<CalendarEventVO> result = new ArrayList<>();

        List<CalendarEvent> events = calendarEventRepository
                .findByStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateAscAllDayDescStartTimeAscIdAsc(
                        rangeEnd, rangeStart);

        for (CalendarEvent event : events) {
            if (!canView(event, user, admin)) {
                continue;
            }
            result.add(toEventVO(event, user, admin));
        }

        // 승인된 휴가 일정을 공유 캘린더에 자동 통합 표시
        List<Holiday> approvedHolidays = holidayRepository.findByResultOrderByStartdayDescSeqDesc("승인");
        for (Holiday holiday : approvedHolidays) {
            LocalDate hStart = tryParseDate(holiday.getStartday());
            LocalDate hEnd = tryParseDate(holiday.getEndday());
            if (hStart == null) continue;
            if (hEnd == null || hEnd.isBefore(hStart)) hEnd = hStart;

            if (!hStart.isAfter(rangeEnd) && !hEnd.isBefore(rangeStart)) {
                result.add(toHolidayVO(holiday, hStart, hEnd));
            }
        }

        result.sort(Comparator
                .comparing(CalendarEventVO::startDate)
                .thenComparing((CalendarEventVO vo) -> !vo.allDay())
                .thenComparing(vo -> vo.startTime() != null ? vo.startTime() : "")
                .thenComparing(CalendarEventVO::uid));

        return result;
    }

    @Transactional
    public CalendarEventVO createEvent(CalendarEventRequest request, UserVO user) {
        requireUser(user);
        ValidatedFields fields = validateAndNormalize(request, user);

        CalendarEvent entity = CalendarEvent.builder()
                .title(fields.title)
                .description(fields.description)
                .scope(fields.scope)
                .department(fields.department)
                .category(fields.category)
                .color(fields.color)
                .startDate(fields.startDate)
                .endDate(fields.endDate)
                .startTime(fields.startTime)
                .endTime(fields.endTime)
                .allDay(fields.allDay)
                .location(fields.location)
                .creatorId(user.getUserId())
                .creatorName(resolveDisplayName(user))
                .build();

        CalendarEvent saved = calendarEventRepository.save(entity);

        if (request.isNotifyMembers()) {
            sendEventNotification(saved, user);
        }

        return toEventVO(saved, user, isAdmin(user));
    }

    @Transactional
    public CalendarEventVO updateEvent(Long id, CalendarEventRequest request, UserVO user) {
        requireUser(user);
        CalendarEvent entity = calendarEventRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "일정을 찾을 수 없습니다."));

        boolean admin = isAdmin(user);
        if (!canEdit(entity, user, admin)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "작성자 또는 관리자만 일정을 수정할 수 있습니다.");
        }

        ValidatedFields fields = validateAndNormalize(request, user);
        entity.setTitle(fields.title);
        entity.setDescription(fields.description);
        entity.setScope(fields.scope);
        entity.setDepartment(fields.department);
        entity.setCategory(fields.category);
        entity.setColor(fields.color);
        entity.setStartDate(fields.startDate);
        entity.setEndDate(fields.endDate);
        entity.setStartTime(fields.startTime);
        entity.setEndTime(fields.endTime);
        entity.setAllDay(fields.allDay);
        entity.setLocation(fields.location);

        CalendarEvent saved = calendarEventRepository.save(entity);
        return toEventVO(saved, user, admin);
    }

    @Transactional
    public void deleteEvent(Long id, UserVO user) {
        requireUser(user);
        CalendarEvent entity = calendarEventRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "일정을 찾을 수 없습니다."));

        if (!canEdit(entity, user, isAdmin(user))) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "작성자 또는 관리자만 일정을 삭제할 수 있습니다.");
        }
        calendarEventRepository.delete(entity);
    }

    private void sendEventNotification(CalendarEvent event, UserVO creator) {
        String dateLabel = event.getStartDate().equals(event.getEndDate())
                ? event.getStartDate().toString()
                : event.getStartDate() + " ~ " + event.getEndDate();
        String timePart = (!event.isAllDay() && event.getStartTime() != null)
                ? " " + event.getStartTime()
                : "";
        String msg = resolveDisplayName(creator) + "님이 일정을 등록했습니다. (" + dateLabel + timePart + ")";

        if ("COMPANY".equals(event.getScope())) {
            notificationService.notifyAllActiveMembers(
                    creator.getUserId(),
                    NotificationService.TYPE_CALENDAR,
                    "[전사 일정] " + event.getTitle(),
                    msg,
                    "/calendar"
            );
        } else if ("DEPARTMENT".equals(event.getScope()) && event.getDepartment() != null && !event.getDepartment().isBlank()) {
            notificationService.notifyDepartmentMembers(
                    event.getDepartment(),
                    creator.getUserId(),
                    NotificationService.TYPE_CALENDAR,
                    "[" + event.getDepartment() + " 일정] " + event.getTitle(),
                    msg,
                    "/calendar"
            );
        }
    }

    private boolean canView(CalendarEvent event, UserVO user, boolean admin) {
        if ("COMPANY".equals(event.getScope())) {
            return true;
        }
        if ("PERSONAL".equals(event.getScope())) {
            return user.getUserId().equals(event.getCreatorId());
        }
        // DEPARTMENT: 같은 부서 또는 작성자 본인 또는 관리자
        if (admin || user.getUserId().equals(event.getCreatorId())) {
            return true;
        }
        String userDept = user.getDepartment() != null ? user.getDepartment().trim() : "";
        String eventDept = event.getDepartment() != null ? event.getDepartment().trim() : "";
        return !userDept.isEmpty() && userDept.equals(eventDept);
    }

    private boolean canEdit(CalendarEvent event, UserVO user, boolean admin) {
        return admin || user.getUserId().equals(event.getCreatorId());
    }

    private CalendarEventVO toEventVO(CalendarEvent e, UserVO user, boolean admin) {
        return new CalendarEventVO(
                "EVENT-" + e.getId(),
                e.getId(),
                "EVENT",
                e.getScope(),
                e.getDepartment() != null ? e.getDepartment() : "",
                e.getCategory(),
                e.getColor(),
                e.getTitle(),
                e.getDescription() != null ? e.getDescription() : "",
                e.getStartDate().toString(),
                e.getEndDate().toString(),
                e.getStartTime() != null ? e.getStartTime() : "",
                e.getEndTime() != null ? e.getEndTime() : "",
                e.isAllDay(),
                e.getLocation() != null ? e.getLocation() : "",
                e.getCreatorId(),
                e.getCreatorName(),
                canEdit(e, user, admin)
        );
    }

    private CalendarEventVO toHolidayVO(Holiday h, LocalDate start, LocalDate end) {
        String dept = h.getDepartment() != null ? h.getDepartment() : "";
        String title = "[" + h.getHolidaytype() + "] " + h.getName() + (dept.isBlank() ? "" : " (" + dept + ")");
        return new CalendarEventVO(
                "HOLIDAY-" + h.getSeq(),
                null,
                "HOLIDAY",
                "HOLIDAY",
                dept,
                "HOLIDAY",
                "amber",
                title,
                h.getContent() != null ? h.getContent() : "",
                start.toString(),
                end.toString(),
                "",
                "",
                true,
                "",
                h.getUserId(),
                h.getName(),
                false
        );
    }

    private ValidatedFields validateAndNormalize(CalendarEventRequest req, UserVO user) {
        String title = req.getTitle() != null ? req.getTitle().trim() : "";
        if (title.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "일정 제목을 입력해 주세요.");
        }

        String scope = req.getScope() != null ? req.getScope().trim().toUpperCase() : "DEPARTMENT";
        if (!VALID_SCOPES.contains(scope)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "일정 범위는 COMPANY, DEPARTMENT, PERSONAL 중 하나여야 합니다.");
        }

        String category = req.getCategory() != null ? req.getCategory().trim().toUpperCase() : "MEETING";
        if (!VALID_CATEGORIES.contains(category)) {
            category = "ETC";
        }

        String color = req.getColor() != null ? req.getColor().trim().toLowerCase() : "";
        if (!VALID_COLORS.contains(color)) {
            color = defaultColorForScope(scope, category);
        }

        LocalDate startDate = parseRequiredDate(req.getStartDate(), "시작 날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)");
        LocalDate endDate = (req.getEndDate() == null || req.getEndDate().isBlank())
                ? startDate
                : parseRequiredDate(req.getEndDate(), "종료 날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)");

        if (endDate.isBefore(startDate)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "종료 날짜는 시작 날짜보다 빠를 수 없습니다.");
        }

        boolean allDay = req.isAllDay();
        String startTime = null;
        String endTime = null;
        if (!allDay) {
            startTime = normalizeTime(req.getStartTime());
            endTime = normalizeTime(req.getEndTime());
            if (startTime == null && endTime == null) {
                allDay = true;
            } else if (startTime != null && endTime != null && startDate.equals(endDate) && endTime.compareTo(startTime) < 0) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "종료 시간은 시작 시간보다 빠를 수 없습니다.");
            }
        }

        String department = "DEPARTMENT".equals(scope)
                ? (user.getDepartment() != null ? user.getDepartment().trim() : "")
                : "";

        String description = req.getDescription() != null ? req.getDescription().trim() : "";
        String location = req.getLocation() != null ? req.getLocation().trim() : "";

        return new ValidatedFields(
                title, description, scope, department, category, color,
                startDate, endDate, startTime, endTime, allDay, location
        );
    }

    private String defaultColorForScope(String scope, String category) {
        if ("DEADLINE".equals(category)) return "rose";
        return switch (scope) {
            case "COMPANY" -> "indigo";
            case "DEPARTMENT" -> "emerald";
            default -> "sky";
        };
    }

    private String normalizeTime(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        if (!TIME_PATTERN.matcher(trimmed).matches()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "시간 형식이 올바르지 않습니다. (HH:mm)");
        }
        return trimmed;
    }

    private LocalDate parseRequiredDate(String raw, String errMsg) {
        LocalDate parsed = tryParseDate(raw);
        if (parsed == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, errMsg);
        }
        return parsed;
    }

    private LocalDate parseDateOrDefault(String raw, LocalDate fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        return parseRequiredDate(raw, "날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)");
    }

    private LocalDate tryParseDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private boolean isAdmin(UserVO user) {
        return user != null && ("admin".equalsIgnoreCase(user.getUserId()) || "관리자".equals(user.getPosition()));
    }

    private String resolveDisplayName(UserVO user) {
        return (user.getUserName() != null && !user.getUserName().isBlank())
                ? user.getUserName()
                : user.getUserId();
    }

    private void requireUser(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }

    private record ValidatedFields(
            String title,
            String description,
            String scope,
            String department,
            String category,
            String color,
            LocalDate startDate,
            LocalDate endDate,
            String startTime,
            String endTime,
            boolean allDay,
            String location
    ) {
    }
}
