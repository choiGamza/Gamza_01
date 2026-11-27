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
import org.springframework.mock.web.MockMultipartFile;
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

    private SessionUserPrincipal plan1Principal() {
        return new SessionUserPrincipal(UserVO.builder()
                .seq(4)
                .userId("plan1")
                .userName("박기획")
                .department("기획팀")
                .position("대리")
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
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("sec1@gamza.local"));

        // 관리자 직원 개인정보 전체 수정 (이름, 성별, 연락처, 주소, 이메일, 사번, 비밀번호)
        mockMvc.perform(put("/api/admin/members/{userId}", "sec1")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userName\":\"최보안수정\",\"department\":\"개발팀\",\"position\":\"과장\",\"sex\":\"여\",\"phonenum\":\"010-7777-8888\",\"address\":\"경기도 성남시\",\"email\":\"sec1_updated@gamza.local\",\"registernum\":\"940101-2******\",\"userPw\":\"newpass99\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userName").value("최보안수정"))
                .andExpect(jsonPath("$.data.position").value("과장"))
                .andExpect(jsonPath("$.data.sex").value("여"))
                .andExpect(jsonPath("$.data.phonenum").value("010-7777-8888"))
                .andExpect(jsonPath("$.data.address").value("경기도 성남시"))
                .andExpect(jsonPath("$.data.email").value("sec1_updated@gamza.local"))
                .andExpect(jsonPath("$.data.registernum").value("940101-2******"));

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

        // 3-1. 채팅방 이미지 전송 + 비이미지 차단(400) + 비참여자 접근 차단(403)
        MockMultipartFile chatImage = new MockMultipartFile(
                "file", "wireframe.png", "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A});
        MvcResult imgSendRes = mockMvc.perform(multipart("/api/chat/rooms/{roomId}/images", dmRoomId)
                        .file(chatImage)
                        .param("caption", "화면 시안 공유드립니다")
                        .with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.type").value("IMAGE"))
                .andExpect(jsonPath("$.data.content", containsString("wireframe.png")))
                .andExpect(jsonPath("$.data.content", containsString("화면 시안 공유드립니다")))
                .andReturn();
        String imgContent = objectMapper.readTree(imgSendRes.getResponse().getContentAsString())
                .path("data").path("content").asText();
        String[] imgParts = imgContent.substring("IMAGE:".length()).split("\\|");
        String chatImageViewUrl = imgParts[1];

        // 비이미지 파일은 400 차단
        MockMultipartFile nonImage = new MockMultipartFile(
                "file", "memo.txt", "text/plain", "not an image".getBytes());
        mockMvc.perform(multipart("/api/chat/rooms/{roomId}/images", dmRoomId)
                        .file(nonImage)
                        .with(user(devPrincipal())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ERR-400"));

        // 참여 멤버(dev2)는 이미지 조회 가능, 비참여자(plan1)는 403 차단
        mockMvc.perform(get(chatImageViewUrl).with(user(dev2Principal())))
                .andExpect(status().isOk());
        mockMvc.perform(get(chatImageViewUrl).with(user(plan1Principal())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 4. 멤버 추가 초대 (1:1 DM -> GROUP 승격, 3명)
        mockMvc.perform(post("/api/chat/rooms/{roomId}/members", dmRoomId)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberIds\":[\"plan1\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roomType").value("GROUP"))
                .andExpect(jsonPath("$.data.memberCount").value(3));

        // 초대 완료 후에는 plan1도 해당 방 이미지 조회 가능
        mockMvc.perform(get(chatImageViewUrl).with(user(plan1Principal())))
                .andExpect(status().isOk());

        // 5. 개설자도 관리자도 아닌 참여자(dev2)의 방 삭제 시도 -> 403 Forbidden
        mockMvc.perform(delete("/api/chat/rooms/{roomId}", dmRoomId).with(user(dev2Principal())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 6. 개설자(dev1) 방 삭제 성공 후 메시지·첨부 이미지 모두 정리(404)
        mockMvc.perform(delete("/api/chat/rooms/{roomId}", dmRoomId).with(user(devPrincipal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/chat/rooms/{roomId}/messages", dmRoomId).with(user(devPrincipal())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ERR-404"));

        mockMvc.perform(get(chatImageViewUrl).with(user(devPrincipal())))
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
    @DisplayName("실시간 알림 센터: 도메인 이벤트 자동 알림 생성(중요공지/댓글/휴가결재/프로젝트) -> 단건/전체 읽음 -> 삭제")
    void notificationCenterLifecycleFlow() throws Exception {
        // 기존 dev2 알림 비우기
        mockMvc.perform(delete("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk());

        // 1. 관리자가 중요 공지 등록 -> dev2에게 NOTICE 알림 자동 발송
        mockMvc.perform(post("/notice/create")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"긴급 서버 점검 안내\",\"content\":\"오늘 밤 점검\",\"important\":\"true\"}"))
                .andExpect(status().isOk());

        // 2. dev1이 dev2를 포함한 팀 프로젝트 생성 -> dev2에게 PROJECT 알림 자동 발송
        mockMvc.perform(post("/api/projects")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"알림 센터 검증 프로젝트\",\"members\":[\"dev2\"]}"))
                .andExpect(status().isOk());

        // 3. dev2 알림 목록 조회 -> 미확인 2건 이상 확인
        MvcResult listRes = mockMvc.perform(get("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(2))
                .andExpect(jsonPath("$.data.items.length()").value(2))
                .andReturn();

        long firstNotiId = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .path("data").path("items").get(0).path("id").asLong();
        assertTrue(firstNotiId > 0);

        // 4. 단건 읽음 처리 -> 미확인 1건
        mockMvc.perform(put("/api/notifications/{id}/read", firstNotiId).with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.read").value(true));

        mockMvc.perform(get("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));

        // 5. 전체 읽음 처리 -> 미확인 0건
        mockMvc.perform(put("/api/notifications/read-all").with(user(dev2Principal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(0));

        // 6. 단건 삭제 후 1건 남음 확인
        mockMvc.perform(delete("/api/notifications/{id}", firstNotiId).with(user(dev2Principal())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(1));
    }

    @Test
    @DisplayName("공유 캘린더: 통합 조회(승인 휴가 포함) -> 부서 일정 등록+실시간 알림 -> 타부서 비노출 -> 권한 검증(403) -> 수정/삭제")
    void sharedCalendarLifecycleFlow() throws Exception {
        LocalDate today = LocalDate.now();
        String start = today.minusDays(5).toString();
        String end = today.plusDays(15).toString();

        // 기존 dev2 알림 초기화
        mockMvc.perform(delete("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk());

        // 1. 기간 조회 시 시드된 전사 일정 + 승인된 휴가(plan1)가 통합 반환됨
        MvcResult initialRes = mockMvc.perform(get("/api/calendar/events")
                        .param("start", start)
                        .param("end", end)
                        .with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.length()").value(greaterThanOrEqualTo(3)))
                .andReturn();

        String initialBody = initialRes.getResponse().getContentAsString();
        assertTrue(initialBody.contains("HOLIDAY"));

        // 2. dev1이 개발팀 부서 일정 등록 + 알림 발송 체크 -> 같은 부서 dev2에게 CALENDAR 알림 발송
        String eventDate = today.plusDays(4).toString();
        MvcResult createRes = mockMvc.perform(post("/api/calendar/events")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"개발팀 아키텍처 리뷰\",\"description\":\"캘린더 API 점검\",\"scope\":\"DEPARTMENT\",\"category\":\"MEETING\",\"color\":\"emerald\",\"startDate\":\"" + eventDate + "\",\"endDate\":\"" + eventDate + "\",\"allDay\":false,\"startTime\":\"14:00\",\"endTime\":\"15:00\",\"location\":\"회의실 B\",\"notifyMembers\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.scope").value("DEPARTMENT"))
                .andExpect(jsonPath("$.data.department").value("개발팀"))
                .andExpect(jsonPath("$.data.editable").value(true))
                .andReturn();

        long eventId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();
        assertTrue(eventId > 0);

        // dev2 알림에 CALENDAR 알림 도착 확인
        mockMvc.perform(get("/api/notifications").with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1))
                .andExpect(jsonPath("$.data.items[0].type").value("CALENDAR"));

        // 3. 타부서(기획팀 plan1)는 개발팀 부서 일정을 조회할 수 없음
        MvcResult planRes = mockMvc.perform(get("/api/calendar/events")
                        .param("start", start)
                        .param("end", end)
                        .with(user(plan1Principal())))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(planRes.getResponse().getContentAsString().contains("개발팀 아키텍처 리뷰"));

        // 4. 작성자가 아닌 일반 직원(dev2)의 수정/삭제 시도 -> 403 Forbidden
        mockMvc.perform(put("/api/calendar/events/{id}", eventId)
                        .with(user(dev2Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"무단 수정\",\"scope\":\"DEPARTMENT\",\"category\":\"MEETING\",\"startDate\":\"" + eventDate + "\",\"allDay\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        mockMvc.perform(delete("/api/calendar/events/{id}", eventId)
                        .with(user(dev2Principal())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 5. 작성자(dev1)가 수정 후 삭제 -> 정상 처리
        mockMvc.perform(put("/api/calendar/events/{id}", eventId)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"개발팀 아키텍처 리뷰 (시간 변경)\",\"scope\":\"DEPARTMENT\",\"category\":\"MEETING\",\"color\":\"indigo\",\"startDate\":\"" + eventDate + "\",\"endDate\":\"" + eventDate + "\",\"allDay\":false,\"startTime\":\"15:00\",\"endTime\":\"16:00\",\"location\":\"회의실 C\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("개발팀 아키텍처 리뷰 (시간 변경)"))
                .andExpect(jsonPath("$.data.startTime").value("15:00"));

        mockMvc.perform(delete("/api/calendar/events/{id}", eventId)
                        .with(user(devPrincipal())))
                .andExpect(status().isOk());

        // 삭제 후 재삭제 시도 -> 404
        mockMvc.perform(delete("/api/calendar/events/{id}", eventId)
                        .with(user(devPrincipal())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ERR-404"));
    }

    @Test
    @DisplayName("파일 첨부 & 이미지 업로드: 게시글 첨부/다운로드/삭제 + 프로젝트 자료실 + 관리자 전용 사원 프로필 사진(일반직원 403)")
    void fileAttachmentAndAdminOnlyProfileImageFlow() throws Exception {
        // 1. 게시글 생성 후 이미지/문서 파일 다중 첨부
        MvcResult noticeRes = mockMvc.perform(post("/notice/create")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"첨부파일 테스트 게시글\",\"content\":\"본문입니다\",\"important\":\"false\"}"))
                .andExpect(status().isOk())
                .andReturn();
        int bid = objectMapper.readTree(noticeRes.getResponse().getContentAsString())
                .path("data").path("bid").asInt();

        MockMultipartFile imgFile = new MockMultipartFile(
                "files", "diagram.png", "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A});
        MockMultipartFile docFile = new MockMultipartFile(
                "files", "회의록.txt", "text/plain", "감자 코딩국 첨부 테스트".getBytes(java.nio.charset.StandardCharsets.UTF_8));

        MvcResult uploadRes = mockMvc.perform(multipart("/api/files/notice/{bid}", bid)
                        .file(imgFile)
                        .file(docFile)
                        .with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].image").value(true))
                .andExpect(jsonPath("$.data[1].originalName").value("회의록.txt"))
                .andReturn();

        long imgFileId = objectMapper.readTree(uploadRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();
        long docFileId = objectMapper.readTree(uploadRes.getResponse().getContentAsString())
                .path("data").get(1).path("id").asLong();

        // 2. 목록 조회 + 인라인 보기 + 다운로드
        mockMvc.perform(get("/api/files")
                        .param("targetType", "NOTICE")
                        .param("targetId", String.valueOf(bid))
                        .with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));

        mockMvc.perform(get("/api/files/{id}/view", imgFileId).with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("image/png")));

        mockMvc.perform(get("/api/files/{id}/download", docFileId).with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        // 3. 타인이 첨부파일 삭제 시도 -> 403 Forbidden
        mockMvc.perform(delete("/api/files/{id}", docFileId).with(user(dev2Principal())))
                .andExpect(status().isForbidden());

        // 업로더 본인 삭제 성공
        mockMvc.perform(delete("/api/files/{id}", docFileId).with(user(devPrincipal())))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/files/{id}", imgFileId).with(user(devPrincipal())))
                .andExpect(status().isOk());

        // 4. 팀 프로젝트(1번) 자료실 파일 업로드 및 정리
        MockMultipartFile projFile = new MockMultipartFile(
                "files", "spec.pdf", "application/pdf", "%PDF-1.4 sample".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        MvcResult projUploadRes = mockMvc.perform(multipart("/api/files/project/{number}", 1)
                        .file(projFile)
                        .with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].originalName").value("spec.pdf"))
                .andReturn();
        long projFileId = objectMapper.readTree(projUploadRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();
        mockMvc.perform(delete("/api/files/{id}", projFileId).with(user(devPrincipal())))
                .andExpect(status().isOk());

        // 5. 사원 프로필 사진 업로드: 일반 직원(dev1) 시도 -> 403 Forbidden (관리자 전용!)
        MockMultipartFile avatarFile = new MockMultipartFile(
                "file", "avatar.png", "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47});
        mockMvc.perform(multipart("/api/admin/members/{userId}/profile-image", "dev1")
                        .file(avatarFile)
                        .with(user(devPrincipal())))
                .andExpect(status().isForbidden());

        // 6. 관리자(admin)는 dev1 프로필 사진 변경 및 기본값 복원 성공
        mockMvc.perform(multipart("/api/admin/members/{userId}/profile-image", "dev1")
                        .file(avatarFile)
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.profileimg").value(containsString("/api/files/")));

        mockMvc.perform(delete("/api/admin/members/{userId}/profile-image", "dev1")
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.profileimg").value("true"));
    }

    @Test
    @DisplayName("OpenAPI 3 (Swagger) 스펙 JSON 정상 노출 검증")
    void openApiDocsAvailable() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Gamza WorkSpace API")));
    }

    @Test
    @DisplayName("전자결재: 다단계 기안 상신 -> 증빙 첨부 -> 순서 위반 403 -> 1차/2차 승인 -> 반려(사유 필수) -> 기안 회수 및 삭제")
    void electronicApprovalMultiStepWorkflow() throws Exception {
        // 1. dev2가 2단계 지출결의서 상신 (1차: dev1 -> 2차: admin, 참조인: plan1)
        MvcResult createRes = mockMvc.perform(post("/api/approvals")
                        .with(user(dev2Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"docType\":\"EXPENSE\",\"title\":\"테스트 모니터 구매 지출결의\",\"content\":\"개발용 27인치 모니터 1대 구매 신청\",\"amount\":320000,\"startDate\":\"2026-12-10\",\"approverIds\":[\"dev1\",\"admin\"],\"referrerIds\":[\"plan1\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.currentStep").value(1))
                .andExpect(jsonPath("$.data.totalSteps").value(2))
                .andExpect(jsonPath("$.data.docNo").value(containsString("GAMZA-")))
                .andExpect(jsonPath("$.data.referrers[0].referrerId").value("plan1"))
                .andReturn();
        long docId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // 2. 기안자(dev2)가 영수증 증빙 이미지 첨부 -> 결재자(dev1) 및 참조인(plan1) 조회 성공
        MockMultipartFile receipt = new MockMultipartFile(
                "files", "receipt.png", "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47});
        mockMvc.perform(multipart("/api/files/approval/{documentId}", docId)
                        .file(receipt)
                        .with(user(dev2Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].originalName").value("receipt.png"));

        mockMvc.perform(get("/api/files")
                        .param("targetType", "APPROVAL")
                        .param("targetId", String.valueOf(docId))
                        .with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        // 참조인(plan1): 참조 문서함 조회·첨부 조회 가능, 결재 승인 시도 -> 403 Forbidden
        mockMvc.perform(get("/api/approvals").param("box", "referenced").with(user(plan1Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.counts.referenced").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/files")
                        .param("targetType", "APPROVAL")
                        .param("targetId", String.valueOf(docId))
                        .with(user(plan1Principal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(post("/api/approvals/{id}/approve", docId)
                        .with(user(plan1Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"참조인이 승인 시도\"}"))
                .andExpect(status().isForbidden());

        // 3. 2차 결재자(admin)가 1차 결재 전에 먼저 승인 시도 -> 403 Forbidden
        mockMvc.perform(post("/api/approvals/{id}/approve", docId)
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"미리 승인\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 4. 1차 결재자(dev1) 대기함 확인 후 승인 -> IN_PROGRESS, currentStep=2
        mockMvc.perform(get("/api/approvals").param("box", "inbox").with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.counts.inbox").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));

        mockMvc.perform(post("/api/approvals/{id}/approve", docId)
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"업무 필요성 확인, 1차 승인합니다.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.currentStep").value(2));

        // 5. 2차 결재자(admin) 최종 승인 -> APPROVED
        mockMvc.perform(post("/api/approvals/{id}/approve", docId)
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"최종 승인 완료\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // 관리자 권한으로 테스트 문서 및 첨부 정리
        mockMvc.perform(delete("/api/approvals/{id}", docId).with(user(adminPrincipal())))
                .andExpect(status().isOk());

        // 6. 반려 흐름: 사유 누락 시 400 -> 사유 입력 시 REJECTED -> 기안자 삭제
        MvcResult rejectDocRes = mockMvc.perform(post("/api/approvals")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"docType\":\"PROPOSAL\",\"title\":\"반려 테스트 품의\",\"content\":\"테스트 본문\",\"approverIds\":[\"plan1\"]}"))
                .andExpect(status().isOk())
                .andReturn();
        long rejectDocId = objectMapper.readTree(rejectDocRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/approvals/{id}/reject", rejectDocId)
                        .with(user(plan1Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ERR-400"));

        mockMvc.perform(post("/api/approvals/{id}/reject", rejectDocId)
                        .with(user(plan1Principal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"세부 견적서 보완 후 재상신 바랍니다.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        mockMvc.perform(delete("/api/approvals/{id}", rejectDocId).with(user(devPrincipal())))
                .andExpect(status().isOk());

        // 7. 기안 회수 흐름: PENDING 상태에서 기안자 회수 -> CANCELED -> 삭제
        MvcResult cancelDocRes = mockMvc.perform(post("/api/approvals")
                        .with(user(devPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"docType\":\"GENERAL\",\"title\":\"회수 테스트 기안\",\"content\":\"회수용 문서\",\"approverIds\":[\"admin\"]}"))
                .andExpect(status().isOk())
                .andReturn();
        long cancelDocId = objectMapper.readTree(cancelDocRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/approvals/{id}/cancel", cancelDocId).with(user(devPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELED"));

        mockMvc.perform(delete("/api/approvals/{id}", cancelDocId).with(user(devPrincipal())))
                .andExpect(status().isOk());
    }
}
