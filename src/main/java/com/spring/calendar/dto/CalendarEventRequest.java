package com.spring.calendar.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class CalendarEventRequest {

    @NotBlank(message = "일정 제목을 입력해 주세요.")
    @Size(max = 120, message = "제목은 120자 이내로 입력해 주세요.")
    private String title;

    @Size(max = 2000, message = "설명은 2000자 이내로 입력해 주세요.")
    private String description;

    /** COMPANY, DEPARTMENT, PERSONAL */
    private String scope;

    /** MEETING, EVENT, DEADLINE, PERSONAL, ETC */
    private String category;

    /** indigo, emerald, amber, rose, violet, sky */
    private String color;

    @NotBlank(message = "시작 날짜를 선택해 주세요.")
    private String startDate;

    private String endDate;

    private boolean allDay;

    private String startTime;

    private String endTime;

    @Size(max = 120, message = "장소는 120자 이내로 입력해 주세요.")
    private String location;

    /** 전사/부서 일정 등록 시 구성원에게 실시간 알림 발송 여부 */
    private boolean notifyMembers;
}
