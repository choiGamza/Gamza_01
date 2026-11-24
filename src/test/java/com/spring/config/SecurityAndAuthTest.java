package com.spring.config;

import com.spring.auth.AuthService;
import com.spring.auth.dto.LoginRequest;
import com.spring.chatting_room.config.WebSocketAuthHandshakeInterceptor;
import com.spring.chatting_room.config.WebSocketConfig;
import com.spring.chatting_room.controller.ChatController;
import com.spring.chatting_room.model.ChatMessage;
import com.spring.domain.entity.Member;
import com.spring.domain.entity.Notice;
import com.spring.domain.repository.MemberRepository;
import com.spring.domain.repository.NoticeReplyRepository;
import com.spring.domain.repository.NoticeRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.notice.NoticeService;
import com.spring.notice.dto.NoticeSaveRequest;
import com.spring.vo.NoticeVO;
import com.spring.vo.UserVO;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

class SecurityAndAuthTest {

    private static final String SCHEMA_ADMIN_BCRYPT_HASH =
            "$2a$10$I4gRX8gI5hQuwS9FU.Me8.E.xvBjqIcq6ib9hCGW1hRagnVmDH6GO";

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void schemaSeedAdminHashMatchesAdminPassword() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        assertTrue(encoder.matches("admin", SCHEMA_ADMIN_BCRYPT_HASH),
                "sql/schema.sql admin BCrypt hash must match 'admin'");
        assertFalse(encoder.matches("wrong", SCHEMA_ADMIN_BCRYPT_HASH));
    }

    @Test
    void dbLoginWithBcryptHashSucceedsAndStripsPasswordAndRotatesSession() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        Member dbMember = Member.builder()
                .seq(10)
                .userId("tester")
                .userPw(encoder.encode("secret123!"))
                .userName("홍길동")
                .deleteFlag(0)
                .build();

        MemberRepository memberRepository = mock(MemberRepository.class);
        when(memberRepository.findByUserIdAndDeleteFlag("tester", 0)).thenReturn(Optional.of(dbMember));

        AuthService service = new AuthService(memberRepository, encoder, null);
        ReflectionTestUtils.setField(service, "tempAdminEnabled", false);

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        String originalSessionId = session.getId();
        request.setSession(session);

        Map<String, Object> res = service.login(new LoginRequest("tester", "secret123!"), request, session);
        assertEquals("true", res.get("Success"));
        assertNotEquals(originalSessionId, session.getId(), "Session ID should rotate on login");

        UserVO sessionUser = (UserVO) session.getAttribute(SecuritySessionHelper.SESSION_USER_KEY);
        assertNotNull(sessionUser);
        assertEquals("tester", sessionUser.getUserId());
        assertNull(sessionUser.getUserPw(), "Password hash must not be stored in HttpSession");
        assertEquals("미지정", sessionUser.getDepartment());
        assertEquals("사원", sessionUser.getPosition());
    }

    @Test
    void legacyPlaintextPasswordAutoUpgradesToBcryptOnLogin() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        Member legacyMember = Member.builder()
                .seq(2)
                .userId("legacyUser")
                .userPw("plain1234")
                .userName("레거시")
                .deleteFlag(0)
                .build();

        MemberRepository memberRepository = mock(MemberRepository.class);
        when(memberRepository.findByUserIdAndDeleteFlag("legacyUser", 0)).thenReturn(Optional.of(legacyMember));
        when(memberRepository.save(any(Member.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthService service = new AuthService(memberRepository, encoder, null);
        ReflectionTestUtils.setField(service, "tempAdminEnabled", false);

        MockHttpSession session = new MockHttpSession();
        Map<String, Object> res = service.login(new LoginRequest("legacyUser", "plain1234"), null, session);
        assertEquals("true", res.get("Success"));
        verify(memberRepository).save(legacyMember);
        assertTrue(legacyMember.getUserPw().startsWith("$2a$"));
        assertTrue(encoder.matches("plain1234", legacyMember.getUserPw()));
    }

    @Test
    void dbOutageRespectsTempAdminFallbackToggle() {
        MemberRepository failingRepo = mock(MemberRepository.class);
        when(failingRepo.findByUserIdAndDeleteFlag(any(), anyInt()))
                .thenThrow(new DataAccessResourceFailureException("DB offline"));

        AuthService service = new AuthService(failingRepo, new BCryptPasswordEncoder(), null);
        ReflectionTestUtils.setField(service, "tempAdminId", "admin");
        ReflectionTestUtils.setField(service, "tempAdminPw", "admin");

        LoginRequest req = new LoginRequest("admin", "admin");

        ReflectionTestUtils.setField(service, "tempAdminEnabled", false);
        Map<String, Object> blockedRes = service.login(req, null, new MockHttpSession());
        assertEquals("false", blockedRes.get("Success"));

        ReflectionTestUtils.setField(service, "tempAdminEnabled", true);
        MockHttpSession fallbackSession = new MockHttpSession();
        Map<String, Object> fallbackRes = service.login(req, null, fallbackSession);
        assertEquals("true", fallbackRes.get("Success"));
        assertNotNull(fallbackSession.getAttribute(SecuritySessionHelper.SESSION_USER_KEY));
    }

    @Test
    void webSocketHandshakeBlocksUnauthenticatedAndCopiesAuthenticatedUser() {
        WebSocketAuthHandshakeInterceptor interceptor = new WebSocketAuthHandshakeInterceptor();

        MockHttpServletRequest unauthReq = new MockHttpServletRequest("GET", "/ws");
        MockHttpServletResponse unauthRes = new MockHttpServletResponse();
        Map<String, Object> unauthAttrs = new HashMap<>();
        boolean allowedUnauth = interceptor.beforeHandshake(
                new ServletServerHttpRequest(unauthReq),
                new ServletServerHttpResponse(unauthRes),
                null,
                unauthAttrs
        );
        assertFalse(allowedUnauth);
        assertEquals(HttpStatus.UNAUTHORIZED.value(), unauthRes.getStatus());

        MockHttpServletRequest authReq = new MockHttpServletRequest("GET", "/ws");
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SecuritySessionHelper.SESSION_USER_KEY, UserVO.builder()
                .userId("hong")
                .userName("홍길동")
                .department("개발팀")
                .build());
        authReq.setSession(session);
        MockHttpServletResponse authRes = new MockHttpServletResponse();
        Map<String, Object> authAttrs = new HashMap<>();

        boolean allowedAuth = interceptor.beforeHandshake(
                new ServletServerHttpRequest(authReq),
                new ServletServerHttpResponse(authRes),
                null,
                authAttrs
        );
        assertTrue(allowedAuth);
        assertEquals("hong", authAttrs.get(WebSocketAuthHandshakeInterceptor.ATTR_USER_ID));
        assertEquals("홍길동", authAttrs.get(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME));
        assertEquals("개발팀", authAttrs.get(WebSocketAuthHandshakeInterceptor.ATTR_DEPARTMENT));
    }

    @Test
    void chatControllerOverridesSpoofedSenderWithSessionUsername() {
        ChatController controller = new ChatController();
        SimpMessageHeaderAccessor accessor = SimpMessageHeaderAccessor.create();
        Map<String, Object> attrs = new HashMap<>();
        attrs.put(WebSocketAuthHandshakeInterceptor.ATTR_USERNAME, "실제사용자");
        accessor.setSessionAttributes(attrs);

        ChatMessage msg = new ChatMessage();
        msg.setType(ChatMessage.MessageType.CHAT);
        msg.setSender("위조된발신자");
        msg.setContent("안녕하세요");

        ChatMessage result = controller.sendMessage("개발팀", msg, accessor);
        assertEquals("실제사용자", result.getSender());
    }

    @Test
    void webSocketConfigRejectsWildcardOrigins() {
        WebSocketConfig config = new WebSocketConfig();
        ReflectionTestUtils.setField(config, "allowedOrigins", "http://localhost:8080, *, https://gamza.local");
        String[] parsed = (String[]) ReflectionTestUtils.invokeMethod(config, "parseAllowedOrigins");
        assertArrayEquals(new String[]{"http://localhost:8080", "https://gamza.local"}, parsed);
    }

    @Test
    void noticeServiceEnforcesImportanceAndOwnership() {
        Notice existingNotice = Notice.builder()
                .bid(1)
                .name("ownerUser")
                .title("기존 글")
                .content("기존 내용")
                .important("false")
                .build();

        NoticeRepository noticeRepository = mock(NoticeRepository.class);
        NoticeReplyRepository noticeReplyRepository = mock(NoticeReplyRepository.class);
        when(noticeRepository.findById(1)).thenReturn(Optional.of(existingNotice));
        when(noticeRepository.save(any(Notice.class))).thenAnswer(inv -> {
            Notice n = inv.getArgument(0);
            return Notice.builder()
                    .bid(99)
                    .name(n.getName())
                    .title(n.getTitle())
                    .content(n.getContent())
                    .important(n.getImportant())
                    .build();
        });

        NoticeService service = new NoticeService(noticeRepository, noticeReplyRepository);
        UserVO normalUser = UserVO.builder().userId("otherUser").userName("다른사람").build();

        // 일반 사용자가 important=true 요청해도 강제로 false 저장
        NoticeVO created = service.createNotice(
                new NoticeSaveRequest("공지시도", "내용", "true"),
                normalUser
        );
        assertEquals("false", created.getImportant());
        assertEquals("otherUser", created.getName());

        // 타인의 게시글 삭제 시도 시 BusinessException(FORBIDDEN) 차단
        BusinessException ex = assertThrows(BusinessException.class, () -> service.deleteNotice(1, normalUser));
        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
        assertTrue(ex.getMessage().contains("작성자"));
    }
}
