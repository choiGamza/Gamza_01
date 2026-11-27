package com.spring.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.vo.UserVO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DomainApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private SessionUserPrincipal adminPrincipal() {
        return new SessionUserPrincipal(UserVO.builder()
                .seq(1)
                .userId("admin")
                .userName("관리자")
                .department("관리팀")
                .position("관리자")
                .deleteFlag(0)
                .build());
    }

    private SessionUserPrincipal devPrincipal() {
        return new SessionUserPrincipal(UserVO.builder()
                .seq(2)
                .userId("dev1")
                .userName("김개발")
                .department("개발팀")
                .position("팀장")
                .deleteFlag(0)
                .build());
    }

    private SessionUserPrincipal dev2Principal() {
        return new SessionUserPrincipal(UserVO.builder()
                .seq(3)
                .userId("dev2")
                .userName("이코딩")
                .department("개발팀")
                .position("사원")
                .deleteFlag(0)
                .build());
    }

    @Test
    @DisplayName("인증 흐름: 로그인 -> /api/auth/me 조회 -> 로그아웃 -> 401 차단")
    void authLoginMeLogoutFlow() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/login/loginStart")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"admin\",\"userPw\":\"admin\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.Success").value("true"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertNotNull(session);

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.userId").value("admin"))
                .andExpect(jsonPath("$.data.userName").value("관리자"));

        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/auth/me").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("ERR-401"));
    }

    @Test
    @DisplayName("공지사항/게시판 및 댓글 전체 CRUD 흐름")
    void noticeAndReplyCrudFlow() throws Exception {
        // 생성
        MvcResult createRes = mockMvc.perform(post("/notice/create")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"통합테스트 글\",\"content\":\"본문 내용입니다\",\"important\":\"true\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.Success").value("true"))
                // 일반 사용자는 important=true 요청해도 강제로 false 저장
                .andExpect(jsonPath("$.data.important").value("false"))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(createRes.getResponse().getContentAsString());
        int bid = createdNode.path("data").path("bid").asInt();
        assertTrue(bid > 0);

        // 검색/페이징 조회
        mockMvc.perform(post("/notice/noticeLoad")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"searchType\":\"title\",\"keyword\":\"통합테스트\",\"page\":1,\"size\":10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount").value(1))
                .andExpect(jsonPath("$.data[0].bid").value(bid));

        // 상세 조회 (조회수 증가)
        mockMvc.perform(get("/notice/{bid}", bid).with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notice.title").value("통합테스트 글"))
                .andExpect(jsonPath("$.notice.hit").value(1));

        // 수정
        mockMvc.perform(put("/notice/{bid}", bid)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"수정된 글\",\"content\":\"수정된 본문\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.Success").value("true"));

        // 댓글 추가 및 삭제
        mockMvc.perform(post("/notice/{bid}/replies", bid)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"replycontent\":\"첫 번째 댓글\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.replycontent").value("첫 번째 댓글"));

        mockMvc.perform(delete("/notice/{bid}/replies", bid)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"replyid\":\"dev1\",\"replycontent\":\"첫 번째 댓글\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.Success").value("true"));

        // 게시글 삭제 후 재조회 시 404
        mockMvc.perform(delete("/notice/{bid}", bid).with(user(devPrincipal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/notice/{bid}", bid).with(user(devPrincipal())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ERR-404"));
    }

    @Test
    @DisplayName("조직관리: 부서 생성 -> 직원 등록 -> 인원 있는 부서 삭제 차단(409) -> 이동 -> 빈 부서 삭제 -> 직원 삭제")
    void organizationAndMemberCrudFlow() throws Exception {
        // 부서 생성
        mockMvc.perform(post("/api/admin/departments")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\":\"보안팀\"}"))
                .andExpect(status().isOk());

        // 신규 직원 등록
        mockMvc.perform(post("/api/admin/members")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"sec1\",\"userPw\":\"pass1234\",\"userName\":\"최보안\",\"department\":\"보안팀\",\"position\":\"사원\",\"email\":\"sec1@gamza.local\"}"))
                .andExpect(status().isOk());

        // 소속 인원이 남아있는 부서 삭제 시도 -> 409 Conflict
        mockMvc.perform(delete("/api/admin/departments/{dept}", "보안팀")
                        .with(user(adminPrincipal())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ERR-409"));

        // 직원 부서 이동 (보안팀 -> 개발팀)
        mockMvc.perform(put("/api/admin/members/{userId}", "sec1")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\":\"개발팀\",\"position\":\"대리\"}"))
                .andExpect(status().isOk());

        // 이제 빈 부서가 된 보안팀 삭제 -> 성공
        mockMvc.perform(delete("/api/admin/departments/{dept}", "보안팀")
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk());

        // 내 프로필 수정
        mockMvc.perform(put("/api/members/me")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phonenum\":\"010-9999-8888\",\"address\":\"부산광역시\",\"email\":\"dev1_new@gamza.local\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phonenum").value("010-9999-8888"));

        // 직원 삭제
        mockMvc.perform(delete("/api/admin/members/{userId}", "sec1")
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("휴가관리: 신청 -> 관리자 승인 -> 승인된 휴가 취소 차단(409) -> 대기 휴가 정상 취소")
    void holidayApplyApproveAndCancelFlow() throws Exception {
        // 휴가 신청 #1
        mockMvc.perform(post("/api/holidays")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"holidaytype\":\"연차\",\"startday\":\"2026-12-01\",\"endday\":\"2026-12-02\",\"content\":\"가족 여행\"}"))
                .andExpect(status().isOk());

        // 관리자 승인
        mockMvc.perform(put("/api/admin/holidays/status")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"dev1\",\"holidaytype\":\"연차\",\"startday\":\"2026-12-01\",\"result\":\"승인\"}"))
                .andExpect(status().isOk());

        // 승인된 휴가 취소 시도 -> 409 Conflict
        mockMvc.perform(delete("/api/holidays")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"holidaytype\":\"연차\",\"startday\":\"2026-12-01\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ERR-409"));

        // 휴가 신청 #2 (대기 상태) -> 정상 취소
        mockMvc.perform(post("/api/holidays")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"holidaytype\":\"반차\",\"startday\":\"2026-12-10\",\"endday\":\"2026-12-10\",\"content\":\"병원 방문\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/holidays")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"holidaytype\":\"반차\",\"startday\":\"2026-12-10\"}"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("업무관리: 개인 스티커 메모 CRUD/레이아웃 부분수정 및 팀 프로젝트 진행률 50% 자동계산 -> 삭제")
    void personalTaskAndTeamProjectFlow() throws Exception {
        // 개인 업무(스티커 메모) 등록 -> 내용 수정 -> 위치/크기/색상 부분 수정 -> 삭제
        MvcResult taskCreateRes = mockMvc.perform(post("/api/tasks")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"API 테스트 작성\",\"color\":\"blue\",\"posX\":120,\"posY\":80,\"width\":300,\"height\":240,\"zIndex\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.color").value("blue"))
                .andExpect(jsonPath("$.data.posX").value(120))
                .andExpect(jsonPath("$.data.posY").value(80))
                .andExpect(jsonPath("$.data.width").value(300))
                .andExpect(jsonPath("$.data.height").value(240))
                .andExpect(jsonPath("$.data.zIndex").value(5))
                .andReturn();

        int taskBid = objectMapper.readTree(taskCreateRes.getResponse().getContentAsString())
                .path("data").path("bid").asInt();
        assertTrue(taskBid > 0);

        // 텍스트만 부분 수정 시 기존 스티커 좌표/색상 유지
        mockMvc.perform(put("/api/tasks/{bid}", taskBid)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"API 통합 테스트 완료\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.task").value("API 통합 테스트 완료"))
                .andExpect(jsonPath("$.data.color").value("blue"))
                .andExpect(jsonPath("$.data.posX").value(120));

        // 레이아웃(위치/크기/색상/zIndex)만 부분 수정 시 기존 텍스트 유지
        mockMvc.perform(put("/api/tasks/{bid}", taskBid)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"color\":\"green\",\"posX\":340,\"posY\":150,\"width\":360,\"height\":280,\"zIndex\":9}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.task").value("API 통합 테스트 완료"))
                .andExpect(jsonPath("$.data.color").value("green"))
                .andExpect(jsonPath("$.data.posX").value(340))
                .andExpect(jsonPath("$.data.posY").value(150))
                .andExpect(jsonPath("$.data.width").value(360))
                .andExpect(jsonPath("$.data.height").value(280))
                .andExpect(jsonPath("$.data.zIndex").value(9));

        mockMvc.perform(delete("/api/tasks/{bid}", taskBid).with(user(devPrincipal())))
                .andExpect(status().isOk());

        // 팀 프로젝트 생성
        MvcResult projRes = mockMvc.perform(post("/api/projects")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"React 마이그레이션\",\"members\":[\"dev1\",\"dev2\"]}"))
                .andExpect(status().isOk())
                .andReturn();

        int projectNumber = objectMapper.readTree(projRes.getResponse().getContentAsString())
                .path("number").asInt();
        assertTrue(projectNumber > 0);

        // 업무 분류 및 세부 업무 2건 추가
        mockMvc.perform(post("/api/projects/{number}/tasks", projectNumber)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"프론트 설계\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/projects/{number}/details", projectNumber)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"프론트 설계\",\"taskdetail\":\"라우터 구성\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/projects/{number}/details", projectNumber)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"프론트 설계\",\"taskdetail\":\"API 클라이언트 작성\"}"))
                .andExpect(status().isOk());

        // 2건 중 1건 완료 -> 진행률 50%
        mockMvc.perform(put("/api/projects/{number}/details/progress", projectNumber)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"task\":\"프론트 설계\",\"taskdetail\":\"라우터 구성\",\"progress\":\"complete\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progress").value(50));

        // 상세 조회
        mockMvc.perform(get("/api/projects/{number}", projectNumber).with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tasks[0]").value("프론트 설계"))
                .andExpect(jsonPath("$.details.length()").value(2));

        // 프로젝트 삭제
        mockMvc.perform(delete("/api/projects/{number}", projectNumber).with(user(devPrincipal())))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("메신저 멀티 채팅방: 기본방 조회 -> 1:1 DM 생성/재사용 -> 메시지/스티커 저장 -> 멤버 초대(그룹 승격) -> 권한 검증 및 방 삭제")
    void chatRoomLifecycleFlow() throws Exception {
        // 1. 기본 채팅방(전사 라운지 + 개발팀 채팅방) 조회
        MvcResult roomsRes = mockMvc.perform(get("/api/chat/rooms").with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.length()").value(greaterThanOrEqualTo(2)))
                .andReturn();

        JsonNode roomsNode = objectMapper.readTree(roomsRes.getResponse().getContentAsString()).path("data");
        long publicRoomId = -1;
        for (JsonNode room : roomsNode) {
            if ("PUBLIC".equals(room.path("roomType").asText())) {
                publicRoomId = room.path("id").asLong();
            }
        }
        assertTrue(publicRoomId > 0);

        // 기본 전사 방 삭제 차단 -> 400
        mockMvc.perform(delete("/api/chat/rooms/{roomId}", publicRoomId).with(user(adminPrincipal())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ERR-400"));

        // 2. 1:1 DM 생성 (이름 미입력 + 1명 선택)
        MvcResult dmCreateRes = mockMvc.perform(post("/api/chat/rooms")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"memberIds\":[\"dev2\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roomType").value("DIRECT"))
                .andExpect(jsonPath("$.data.name").value("이코딩"))
                .andExpect(jsonPath("$.data.memberCount").value(2))
                .andReturn();

        long dmRoomId = objectMapper.readTree(dmCreateRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();
        assertTrue(dmRoomId > 0);

        // 동일 상대와 1:1 DM 재요청 시 기존 방 재사용
        mockMvc.perform(post("/api/chat/rooms")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"memberIds\":[\"dev2\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(dmRoomId));

        // 3. 일반 메시지 & 업무 스티커 전송 및 DB 조회 확인
        mockMvc.perform(post("/api/chat/rooms/{roomId}/messages", dmRoomId)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"CHAT\",\"content\":\"코드 리뷰 부탁드려요! 😊\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("CHAT"))
                .andExpect(jsonPath("$.data.senderId").value("dev1"));

        mockMvc.perform(post("/api/chat/rooms/{roomId}/messages", dmRoomId)
                        .with(user(dev2Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"STICKER\",\"content\":\"STICKER:confirm|🫡|확인 완료!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("STICKER"));

        mockMvc.perform(get("/api/chat/rooms/{roomId}/messages", dmRoomId).with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(greaterThanOrEqualTo(3)));

        // 4. 멤버 추가 초대 (1:1 DM -> GROUP 승격, 3명)
        mockMvc.perform(post("/api/chat/rooms/{roomId}/members", dmRoomId)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberIds\":[\"plan1\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roomType").value("GROUP"))
                .andExpect(jsonPath("$.data.memberCount").value(3));

        // 5. 개설자도 관리자도 아닌 참여자(dev2)의 방 삭제 시도 -> 403 Forbidden
        mockMvc.perform(delete("/api/chat/rooms/{roomId}", dmRoomId).with(user(dev2Principal())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 6. 개설자(dev1) 방 삭제 성공 후 재조회 시 404
        mockMvc.perform(delete("/api/chat/rooms/{roomId}", dmRoomId).with(user(devPrincipal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/chat/rooms/{roomId}/messages", dmRoomId).with(user(devPrincipal())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ERR-404"));
    }

    @Test
    @DisplayName("근태관리: 출근 -> 중복 출근 차단(409) -> 메모 수정 -> 퇴근 -> 월간 리포트 -> 관리자 일일 현황(일반직원 403) -> 초기화")
    void attendanceLifecycleAndAdminDailyFlow() throws Exception {
        String today = LocalDate.now().toString();
        String currentMonth = YearMonth.now().toString();

        // 1. admin 오늘 출근 전 상태 확인
        mockMvc.perform(get("/api/attendance/today").with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workState").value("BEFORE"));

        // 2. 출근 처리
        mockMvc.perform(post("/api/attendance/check-in")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memo\":\"본사 출근\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workState").value("WORKING"))
                .andExpect(jsonPath("$.data.memo").value("본사 출근"));

        // 3. 중복 출근 차단 -> 409 Conflict
        mockMvc.perform(post("/api/attendance/check-in").with(user(adminPrincipal())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ERR-409"));

        // 4. 메모 수정
        mockMvc.perform(put("/api/attendance/{workDate}/memo", today)
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memo\":\"오후 외근 예정\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.memo").value("오후 외근 예정"));

        // 5. 퇴근 처리
        mockMvc.perform(post("/api/attendance/check-out").with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workState").value("DONE"));

        // 6. 월간 근태 리포트 조회
        mockMvc.perform(get("/api/attendance/monthly")
                        .param("yearMonth", currentMonth)
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.yearMonth").value(currentMonth))
                .andExpect(jsonPath("$.data.totalWorkDays").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.weeklyMaxMinutes").value(3120));

        // 7. 관리자 일일 전 직원 현황 조회 (관리자 200 / 일반 직원 403)
        mockMvc.perform(get("/api/admin/attendance/daily")
                        .param("date", today)
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalEmployees").value(greaterThanOrEqualTo(4)))
                .andExpect(jsonPath("$.data.workingCount").value(greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.data.doneCount").value(greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/admin/attendance/daily")
                        .with(user(devPrincipal())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 8. 오늘 기록 초기화 -> 다시 BEFORE 상태
        mockMvc.perform(delete("/api/attendance/today").with(user(adminPrincipal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/attendance/today").with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workState").value("BEFORE"));
    }

    @Test
    @DisplayName("OpenAPI 3 (Swagger) 스펙 JSON 정상 노출 검증")
    void openApiDocsAvailable() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Gamza WorkSpace API")));
    }
}
