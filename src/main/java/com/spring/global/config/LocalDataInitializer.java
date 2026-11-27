package com.spring.global.config;

import com.spring.domain.entity.*;
import com.spring.domain.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * local 프로파일(H2 인메모리 DB) 기동 시 개발/테스트용 초기 데이터를 자동 주입합니다.
 */
@Slf4j
@Component
@Profile("local")
@RequiredArgsConstructor
public class LocalDataInitializer implements ApplicationRunner {

    private final DepartmentRepository departmentRepository;
    private final MemberRepository memberRepository;
    private final NoticeRepository noticeRepository;
    private final HolidayRepository holidayRepository;
    private final PersonalTaskRepository personalTaskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectTaskRepository projectTaskRepository;
    private final ProjectTaskDetailRepository projectTaskDetailRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AttendanceRepository attendanceRepository;
    private final NotificationRepository notificationRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final ApprovalDocumentRepository approvalDocumentRepository;
    private final ApprovalLineRepository approvalLineRepository;
    private final ApprovalReferenceRepository approvalReferenceRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (memberRepository.count() > 0) {
            return;
        }

        departmentRepository.save(Department.builder().department("관리팀").totalnum(1).build());
        departmentRepository.save(Department.builder().department("개발팀").totalnum(2).build());
        departmentRepository.save(Department.builder().department("기획팀").totalnum(1).build());

        memberRepository.save(Member.builder()
                .userId("admin")
                .userPw(passwordEncoder.encode("admin"))
                .userName("관리자")
                .department("관리팀")
                .position("관리자")
                .sex("남")
                .phonenum("010-0000-0001")
                .address("서울특별시 강남구")
                .email("admin@gamza.local")
                .profileimg("true")
                .deleteFlag(0)
                .build());

        memberRepository.save(Member.builder()
                .userId("dev1")
                .userPw(passwordEncoder.encode("1234"))
                .userName("김개발")
                .department("개발팀")
                .position("팀장")
                .sex("남")
                .phonenum("010-1111-2222")
                .address("서울특별시 서초구")
                .email("dev1@gamza.local")
                .profileimg("true")
                .deleteFlag(0)
                .build());

        memberRepository.save(Member.builder()
                .userId("dev2")
                .userPw(passwordEncoder.encode("1234"))
                .userName("이코딩")
                .department("개발팀")
                .position("사원")
                .sex("여")
                .phonenum("010-3333-4444")
                .address("경기도 성남시")
                .email("dev2@gamza.local")
                .profileimg("true")
                .deleteFlag(0)
                .build());

        memberRepository.save(Member.builder()
                .userId("plan1")
                .userPw(passwordEncoder.encode("1234"))
                .userName("박기획")
                .department("기획팀")
                .position("대리")
                .sex("여")
                .phonenum("010-5555-6666")
                .address("서울특별시 송파구")
                .email("plan1@gamza.local")
                .profileimg("true")
                .deleteFlag(0)
                .build());

        noticeRepository.save(Notice.builder()
                .name("admin")
                .title("[공지] Gamza WorkSpace Spring Boot 3 업그레이드 안내")
                .content("그룹웨어 백엔드가 Spring Boot 3 + Java 17 + JPA 기반으로 업그레이드되었습니다.\n로컬 개발 모드(H2)에서는 admin/admin 또는 dev1/1234 계정으로 바로 테스트할 수 있습니다.")
                .important("true")
                .build());

        noticeRepository.save(Notice.builder()
                .name("dev1")
                .title("개발팀 주간 회의록 공유")
                .content("이번 주 스프린트 목표: JPA 전환 완료 및 React(TypeScript) 프론트엔드 준비.")
                .important("false")
                .build());

        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String nextDay = todayDate.plusDays(1).toString();
        holidayRepository.save(Holiday.builder()
                .userId("dev2")
                .name("이코딩")
                .department("개발팀")
                .position("사원")
                .holidaytype("연차")
                .startday(today)
                .endday(nextDay)
                .content("개인 사정으로 연차 신청합니다.")
                .result("대기")
                .build());

        String planHolidayDay = todayDate.plusDays(3).toString();
        holidayRepository.save(Holiday.builder()
                .userId("plan1")
                .name("박기획")
                .department("기획팀")
                .position("대리")
                .holidaytype("반차")
                .startday(planHolidayDay)
                .endday(planHolidayDay)
                .content("오후 개인 일정으로 반차 사용합니다.")
                .result("승인")
                .build());

        personalTaskRepository.save(PersonalTask.builder()
                .userId("admin")
                .task("신규 입사자 계정 및 부서 세팅 점검\n- 개발팀/기획팀 권한 확인\n- 초기 비밀번호 전달")
                .color("yellow")
                .posX(28)
                .posY(28)
                .width(280)
                .height(220)
                .zIndex(1)
                .build());
        personalTaskRepository.save(PersonalTask.builder()
                .userId("admin")
                .task("오후 3시 주간 운영 회의 안건\n1. 휴가 결재 대기 건 처리\n2. 사내 공지사항 상단 고정 확인")
                .color("green")
                .posX(332)
                .posY(28)
                .width(280)
                .height(220)
                .zIndex(2)
                .build());
        personalTaskRepository.save(PersonalTask.builder()
                .userId("admin")
                .task("💡 스티커 메모 사용 팁\n- 상단 바를 드래그해 자유롭게 이동\n- 우측 하단 모서리로 크기 조절\n- 내용 입력 후 잠시 멈추면 자동 저장!")
                .color("blue")
                .posX(636)
                .posY(28)
                .width(280)
                .height(220)
                .zIndex(3)
                .build());

        personalTaskRepository.save(PersonalTask.builder()
                .userId("dev1")
                .task("Spring Boot 3 + JPA 전환 검증\n- API 통합 테스트 17/17 확인")
                .color("yellow")
                .posX(28)
                .posY(28)
                .width(280)
                .height(220)
                .zIndex(1)
                .build());
        personalTaskRepository.save(PersonalTask.builder()
                .userId("dev1")
                .task("React 스티커 메모 보드 테스트\n- 드래그 & 리사이즈 후 새로고침 동기화 확인")
                .color("purple")
                .posX(332)
                .posY(28)
                .width(280)
                .height(220)
                .zIndex(2)
                .build());

        projectMemberRepository.save(ProjectMember.builder()
                .projectNumber(1)
                .title("그룹웨어 2.0 리뉴얼")
                .userId("admin")
                .progress(50)
                .sucess(1)
                .totalprogress(2)
                .important(1)
                .build());
        projectMemberRepository.save(ProjectMember.builder()
                .projectNumber(1)
                .title("그룹웨어 2.0 리뉴얼")
                .userId("dev1")
                .progress(50)
                .sucess(1)
                .totalprogress(2)
                .important(1)
                .build());

        projectTaskRepository.save(ProjectTask.builder().projectNumber(1).task("백엔드 현대화").build());
        projectTaskRepository.save(ProjectTask.builder().projectNumber(1).task("프론트엔드 React 전환").build());

        projectTaskDetailRepository.save(ProjectTaskDetail.builder()
                .projectNumber(1)
                .task("백엔드 현대화")
                .taskdetail("Spring Boot 3 + JPA 전환")
                .progress("complete")
                .build());
        projectTaskDetailRepository.save(ProjectTaskDetail.builder()
                .projectNumber(1)
                .task("프론트엔드 React 전환")
                .taskdetail("Vite + React + TypeScript 초기 구성")
                .progress("process")
                .build());

        seedInitialChatRooms();
        seedInitialAttendance();
        seedInitialNotifications(today, nextDay);
        seedInitialCalendarEvents(todayDate);
        seedInitialApprovals(todayDate);

        log.info("로컬 H2 초기 샘플 데이터 주입 완료 (테스트 계정: admin/admin, dev1/1234, dev2/1234, plan1/1234)");
    }

    private void seedInitialChatRooms() {
        ChatRoom publicRoom = chatRoomRepository.save(ChatRoom.builder()
                .name("전사 라운지")
                .roomType("PUBLIC")
                .roomKey("PUBLIC:ALL")
                .creatorId("admin")
                .build());
        for (String uid : List.of("admin", "dev1", "dev2", "plan1")) {
            chatRoomMemberRepository.save(ChatRoomMember.builder()
                    .roomId(publicRoom.getId())
                    .userId(uid)
                    .build());
        }
        chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(publicRoom.getId())
                .senderId("admin")
                .senderName("관리자")
                .messageType("CHAT")
                .content("안녕하세요! 감자 워크스페이스 전사 라운지입니다. 새 채팅방을 만들거나 팀원을 초대해 자유롭게 대화해 보세요.")
                .build());
        chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(publicRoom.getId())
                .senderId("dev1")
                .senderName("김개발")
                .messageType("STICKER")
                .content("STICKER:gamza|🥔|감자 코딩국!")
                .build());

        ChatRoom devRoom = chatRoomRepository.save(ChatRoom.builder()
                .name("개발팀 채팅방")
                .roomType("DEPARTMENT")
                .roomKey("DEPT:개발팀")
                .creatorId("admin")
                .build());
        for (String uid : List.of("dev1", "dev2")) {
            chatRoomMemberRepository.save(ChatRoomMember.builder()
                    .roomId(devRoom.getId())
                    .userId(uid)
                    .build());
        }
        chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(devRoom.getId())
                .senderId("dev1")
                .senderName("김개발")
                .messageType("CHAT")
                .content("오늘 배포 전 최종 테스트 파이팅입니다! 🚀")
                .build());

        ChatRoom adminRoom = chatRoomRepository.save(ChatRoom.builder()
                .name("관리팀 채팅방")
                .roomType("DEPARTMENT")
                .roomKey("DEPT:관리팀")
                .creatorId("admin")
                .build());
        chatRoomMemberRepository.save(ChatRoomMember.builder()
                .roomId(adminRoom.getId())
                .userId("admin")
                .build());

        ChatRoom planRoom = chatRoomRepository.save(ChatRoom.builder()
                .name("기획팀 채팅방")
                .roomType("DEPARTMENT")
                .roomKey("DEPT:기획팀")
                .creatorId("admin")
                .build());
        chatRoomMemberRepository.save(ChatRoomMember.builder()
                .roomId(planRoom.getId())
                .userId("plan1")
                .build());
    }

    private void seedInitialAttendance() {
        LocalDate today = LocalDate.now();
        List<LocalDate> recentWeekdays = new ArrayList<>();
        LocalDate cursor = today.minusDays(1);
        while (recentWeekdays.size() < 6) {
            DayOfWeek dow = cursor.getDayOfWeek();
            if (dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY) {
                recentWeekdays.add(cursor);
            }
            cursor = cursor.minusDays(1);
        }

        // 과거 평일 6일 샘플 근태 기록 (월간 캘린더 & 주간 52시간 게이지 시각화용)
        for (int i = 0; i < recentWeekdays.size(); i++) {
            LocalDate day = recentWeekdays.get(i);

            // admin
            LocalTime adminIn = (i == 2) ? LocalTime.of(9, 18) : LocalTime.of(8, 52);
            LocalTime adminOut = (i == 1) ? LocalTime.of(18, 35) : LocalTime.of(18, 12);
            String adminStatus = (i == 2) ? "LATE" : "NORMAL";
            String adminMemo = (i == 2) ? "외부 미팅 후 출근" : (i == 0 ? "정상 근무" : null);
            saveAttendanceRow("admin", day, adminIn, adminOut, adminStatus, adminMemo);

            // dev1
            LocalTime dev1In = LocalTime.of(8, 55);
            LocalTime dev1Out = (i == 0) ? LocalTime.of(19, 10) : LocalTime.of(18, 20);
            saveAttendanceRow("dev1", day, dev1In, dev1Out, "NORMAL", i == 0 ? "배포 준비 야근" : null);

            // dev2
            LocalTime dev2In = LocalTime.of(9, 3);
            LocalTime dev2Out = (i == 3) ? LocalTime.of(16, 40) : LocalTime.of(18, 5);
            String dev2Status = (i == 3) ? "EARLY_LEAVE" : "NORMAL";
            saveAttendanceRow("dev2", day, dev2In, dev2Out, dev2Status, i == 3 ? "병원 진료 조퇴" : null);

            // plan1
            saveAttendanceRow("plan1", day, LocalTime.of(8, 58), LocalTime.of(18, 15), "NORMAL", null);
        }

        // 오늘 실시간 상태 (admin은 출근 전으로 비워두어 바로 출근 버튼 테스트 가능)
        LocalTime dev1TodayIn = LocalTime.now().isAfter(LocalTime.of(8, 52))
                ? LocalTime.of(8, 52)
                : LocalTime.now().minusMinutes(15);
        attendanceRepository.save(Attendance.builder()
                .userId("dev1")
                .workDate(today)
                .checkInAt(LocalDateTime.of(today, dev1TodayIn))
                .workMinutes(0)
                .status("NORMAL")
                .memo("그룹웨어 근태 기능 개발")
                .build());

        LocalTime plan1TodayIn = LocalTime.now().isAfter(LocalTime.of(9, 24))
                ? LocalTime.of(9, 24)
                : LocalTime.now().minusMinutes(5);
        attendanceRepository.save(Attendance.builder()
                .userId("plan1")
                .workDate(today)
                .checkInAt(LocalDateTime.of(today, plan1TodayIn))
                .workMinutes(0)
                .status("LATE")
                .memo("교통 정체로 지연 출근")
                .build());
    }

    private void seedInitialNotifications(String today, String nextDay) {
        LocalDateTime now = LocalDateTime.now();

        notificationRepository.save(Notification.builder()
                .recipientId("admin")
                .type("HOLIDAY")
                .title("새 휴가 결재 요청")
                .message("이코딩님이 연차 (" + today + " ~ " + nextDay + ") 휴가를 신청했습니다.")
                .link("/adminHoliday")
                .isRead(false)
                .createdAt(now.minusMinutes(12))
                .build());

        notificationRepository.save(Notification.builder()
                .recipientId("admin")
                .type("SYSTEM")
                .title("실시간 알림 센터 오픈")
                .message("휴가 결재, 댓글, 중요 공지, 프로젝트 배정 시 실시간으로 알림을 받을 수 있습니다.")
                .link("/home")
                .isRead(false)
                .createdAt(now.minusMinutes(45))
                .build());

        for (String uid : List.of("dev1", "dev2", "plan1")) {
            notificationRepository.save(Notification.builder()
                    .recipientId(uid)
                    .type("NOTICE")
                    .title("새 중요 공지사항")
                    .message("[[공지] Gamza WorkSpace Spring Boot 3 업그레이드 안내] 중요 공지가 등록되었습니다.")
                    .link("/notice")
                    .isRead(false)
                    .createdAt(now.minusMinutes(30))
                    .build());
        }

        notificationRepository.save(Notification.builder()
                .recipientId("dev1")
                .type("PROJECT")
                .title("새 팀 프로젝트 배정")
                .message("관리자님이 '그룹웨어 2.0 리뉴얼' 프로젝트에 참여 멤버로 배정했습니다.")
                .link("/userTeamSchedule")
                .isRead(false)
                .createdAt(now.minusHours(2))
                .build());
    }

    private void seedInitialCalendarEvents(LocalDate today) {
        calendarEventRepository.save(CalendarEvent.builder()
                .title("감자 코딩국 전사 타운홀 미팅")
                .description("분기 성과 공유, 그룹웨어 2.0 신규 기능 시연 및 Q&A 세션이 진행됩니다.")
                .scope("COMPANY")
                .department("")
                .category("EVENT")
                .color("indigo")
                .startDate(today.plusDays(2))
                .endDate(today.plusDays(2))
                .startTime("14:00")
                .endTime("15:30")
                .allDay(false)
                .location("본사 3층 대회의실")
                .creatorId("admin")
                .creatorName("관리자")
                .build());

        calendarEventRepository.save(CalendarEvent.builder()
                .title("개발팀 주간 스프린트 리뷰 & 데모")
                .description("공유 캘린더·실시간 알림 센터 구현 결과 시연 및 다음 스프린트 백로그 점검")
                .scope("DEPARTMENT")
                .department("개발팀")
                .category("MEETING")
                .color("emerald")
                .startDate(today)
                .endDate(today)
                .startTime("10:30")
                .endTime("11:30")
                .allDay(false)
                .location("개발팀 회의실 A")
                .creatorId("dev1")
                .creatorName("김개발")
                .build());

        calendarEventRepository.save(CalendarEvent.builder()
                .title("그룹웨어 2.0 정식 릴리즈 마감")
                .description("운영 DB 마이그레이션 최종 리허설 및 배포 체크리스트 확정")
                .scope("COMPANY")
                .department("")
                .category("DEADLINE")
                .color("rose")
                .startDate(today.plusDays(5))
                .endDate(today.plusDays(6))
                .allDay(true)
                .location("전사")
                .creatorId("admin")
                .creatorName("관리자")
                .build());

        calendarEventRepository.save(CalendarEvent.builder()
                .title("기획팀 신규 기능 UX 워크숍")
                .description("전자결재 및 문서함 UX 와이어프레임 리뷰")
                .scope("DEPARTMENT")
                .department("기획팀")
                .category("MEETING")
                .color("violet")
                .startDate(today.plusDays(1))
                .endDate(today.plusDays(1))
                .startTime("15:00")
                .endTime("16:30")
                .allDay(false)
                .location("2층 크리에이티브 라운지")
                .creatorId("plan1")
                .creatorName("박기획")
                .build());

        calendarEventRepository.save(CalendarEvent.builder()
                .title("주간 운영 지표 점검 (개인 메모)")
                .description("부서별 근태 현황 및 미결재 휴가 건 정리")
                .scope("PERSONAL")
                .department("")
                .category("PERSONAL")
                .color("sky")
                .startDate(today)
                .endDate(today)
                .startTime("16:00")
                .endTime("17:00")
                .allDay(false)
                .location("자리")
                .creatorId("admin")
                .creatorName("관리자")
                .build());
    }

    private void seedInitialApprovals(LocalDate today) {
        int year = today.getYear();
        LocalDateTime now = LocalDateTime.now();

        // 1. 지출결의서: dev2 기안 -> dev1(1차 승인) -> admin(2차 최종 결재 대기)
        ApprovalDocument doc1 = approvalDocumentRepository.save(ApprovalDocument.builder()
                .docNo(String.format("GAMZA-%d-0001", year))
                .docType("EXPENSE")
                .title("클라우드 테스트 서버 및 개발 장비 구매 지출결의")
                .content("그룹웨어 2.0 성능 테스트 및 QA 환경 구축을 위한 클라우드 테스트 인스턴스(3개월) 및 USB-C 허브/케이블 구매 비용을 신청합니다.\n\n- 테스트 클라우드 크레딧: 350,000원\n- 개발용 테스트 장비 및 케이블: 130,000원\n- 합계: 480,000원 (부가세 포함)")
                .amount(480000L)
                .startDate(today.toString())
                .drafterId("dev2")
                .drafterName("이개발")
                .drafterDept("개발팀")
                .drafterPosition("대리")
                .status("IN_PROGRESS")
                .currentStep(2)
                .totalSteps(2)
                .createdAt(now.minusHours(5))
                .updatedAt(now.minusHours(2))
                .build());
        approvalLineRepository.save(ApprovalLine.builder()
                .documentId(doc1.getId())
                .stepOrder(1)
                .approverId("dev1")
                .approverName("김개발")
                .approverDept("개발팀")
                .approverPosition("팀장")
                .status("APPROVED")
                .comment("QA 환경 구축에 꼭 필요한 지출로 확인했습니다. 1차 승인합니다.")
                .actedAt(now.minusHours(2))
                .build());
        approvalLineRepository.save(ApprovalLine.builder()
                .documentId(doc1.getId())
                .stepOrder(2)
                .approverId("admin")
                .approverName("관리자")
                .approverDept("관리팀")
                .approverPosition("관리자")
                .status("WAITING")
                .build());
        approvalReferenceRepository.save(ApprovalReference.builder()
                .documentId(doc1.getId())
                .referrerId("plan1")
                .referrerName("박기획")
                .referrerDept("기획팀")
                .referrerPosition("대리")
                .build());

        // 2. 외근·출장신청서: plan1 기안 -> dev1(1차 결재 대기) -> admin(2차 예정)
        ApprovalDocument doc2 = approvalDocumentRepository.save(ApprovalDocument.builder()
                .docNo(String.format("GAMZA-%d-0002", year))
                .docType("TRIP")
                .title("협력사 그룹웨어 UX 리서치 및 현장 미팅 출장")
                .content("신규 전자결재 및 대시보드 사용성 개선을 위해 판교 협력사 담당자 미팅 및 현장 인터뷰 출장을 신청합니다.\n\n- 방문처: 판교 테크노밸리 협력사 본사\n- 주요 안건: 전자결재 결재선 UX 피드백 수집 및 도입 일정 협의")
                .amount(65000L)
                .startDate(today.plusDays(2).toString())
                .endDate(today.plusDays(2).toString())
                .drafterId("plan1")
                .drafterName("박기획")
                .drafterDept("기획팀")
                .drafterPosition("대리")
                .status("PENDING")
                .currentStep(1)
                .totalSteps(2)
                .createdAt(now.minusHours(3))
                .updatedAt(now.minusHours(3))
                .build());
        approvalLineRepository.save(ApprovalLine.builder()
                .documentId(doc2.getId())
                .stepOrder(1)
                .approverId("dev1")
                .approverName("김개발")
                .approverDept("개발팀")
                .approverPosition("팀장")
                .status("WAITING")
                .build());
        approvalLineRepository.save(ApprovalLine.builder()
                .documentId(doc2.getId())
                .stepOrder(2)
                .approverId("admin")
                .approverName("관리자")
                .approverDept("관리팀")
                .approverPosition("관리자")
                .status("WAITING")
                .build());
        approvalReferenceRepository.save(ApprovalReference.builder()
                .documentId(doc2.getId())
                .referrerId("dev2")
                .referrerName("이개발")
                .referrerDept("개발팀")
                .referrerPosition("대리")
                .build());

        // 3. 업무품의서: dev1 기안 -> admin(최종 승인 완료)
        ApprovalDocument doc3 = approvalDocumentRepository.save(ApprovalDocument.builder()
                .docNo(String.format("GAMZA-%d-0003", year))
                .docType("PROPOSAL")
                .title("감자 워크스페이스 2.0 전자결재 및 알림 통합 도입 품의")
                .content("사내 페이퍼리스 업무 전환을 위해 지출결의서·품의서·외근신청서를 통합 관리하는 전자결재 모듈과 실시간 알림 연동을 전사 도입하고자 합니다.\n\n- 기대 효과: 결재 리드타임 단축 및 결재 이력 자동 보관")
                .startDate(today.minusDays(2).toString())
                .drafterId("dev1")
                .drafterName("김개발")
                .drafterDept("개발팀")
                .drafterPosition("팀장")
                .status("APPROVED")
                .currentStep(1)
                .totalSteps(1)
                .createdAt(now.minusDays(2))
                .updatedAt(now.minusDays(1))
                .completedAt(now.minusDays(1))
                .build());
        approvalLineRepository.save(ApprovalLine.builder()
                .documentId(doc3.getId())
                .stepOrder(1)
                .approverId("admin")
                .approverName("관리자")
                .approverDept("관리팀")
                .approverPosition("관리자")
                .status("APPROVED")
                .comment("좋은 제안입니다. 일정에 맞춰 전사 배포 진행해 주세요.")
                .actedAt(now.minusDays(1))
                .build());
        approvalReferenceRepository.save(ApprovalReference.builder()
                .documentId(doc3.getId())
                .referrerId("dev2")
                .referrerName("이개발")
                .referrerDept("개발팀")
                .referrerPosition("대리")
                .build());
        approvalReferenceRepository.save(ApprovalReference.builder()
                .documentId(doc3.getId())
                .referrerId("plan1")
                .referrerName("박기획")
                .referrerDept("기획팀")
                .referrerPosition("대리")
                .build());

        // 결재 대기 알림도 초기 1건씩 생성
        notificationRepository.save(Notification.builder()
                .recipientId("admin")
                .type("APPROVAL")
                .title("결재 차례가 되었습니다 (2차)")
                .message("[지출결의서] 클라우드 테스트 서버 및 개발 장비 구매 지출결의 (이개발 기안)")
                .link("/approvals?doc=" + doc1.getId())
                .isRead(false)
                .createdAt(now.minusHours(2))
                .build());
        notificationRepository.save(Notification.builder()
                .recipientId("dev1")
                .type("APPROVAL")
                .title("새 결재 요청이 도착했습니다")
                .message("[외근·출장신청서] 협력사 그룹웨어 UX 리서치 및 현장 미팅 출장 (박기획 기안)")
                .link("/approvals?doc=" + doc2.getId())
                .isRead(false)
                .createdAt(now.minusHours(3))
                .build());
    }

    private void saveAttendanceRow(String userId, LocalDate day, LocalTime inTime, LocalTime outTime,
                                   String status, String memo) {
        LocalDateTime inDt = LocalDateTime.of(day, inTime);
        LocalDateTime outDt = LocalDateTime.of(day, outTime);
        int mins = (int) java.time.Duration.between(inDt, outDt).toMinutes();
        attendanceRepository.save(Attendance.builder()
                .userId(userId)
                .workDate(day)
                .checkInAt(inDt)
                .checkOutAt(outDt)
                .workMinutes(Math.max(0, mins))
                .status(status)
                .memo(memo)
                .build());
    }
}
