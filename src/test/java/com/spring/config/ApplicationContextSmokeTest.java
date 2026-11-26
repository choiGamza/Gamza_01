package com.spring.config;

import com.spring.auth.AuthService;
import com.spring.auth.dto.LoginRequest;
import com.spring.domain.repository.*;
import com.spring.global.error.GlobalExceptionHandler;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.holiday.HolidayService;
import com.spring.notice.NoticeService;
import com.spring.organization.OrganizationService;
import com.spring.task.TaskService;
import com.spring.vo.UserVO;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ApplicationContextSmokeTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JavaMailSender mailSender;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    @Autowired
    private GlobalExceptionHandler globalExceptionHandler;

    @Autowired
    private AuthService authService;

    @Autowired
    private NoticeService noticeService;

    @Autowired
    private OrganizationService organizationService;

    @Autowired
    private HolidayService holidayService;

    @Autowired
    private TaskService taskService;

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private NoticeRepository noticeRepository;

    @Autowired
    private HolidayRepository holidayRepository;

    @Autowired
    private PersonalTaskRepository personalTaskRepository;

    @Autowired
    private ProjectMemberRepository projectMemberRepository;

    @Test
    void springBootContextLoadsWithJpaRepositoriesAndSeedData() {
        assertNotNull(dataSource);
        assertInstanceOf(HikariDataSource.class, dataSource);
        assertNotNull(mailSender);
        assertNotNull(passwordEncoder);
        assertNotNull(globalExceptionHandler);

        assertTrue(memberRepository.count() >= 4);
        assertTrue(departmentRepository.count() >= 3);
        assertTrue(noticeRepository.count() >= 2);
        assertTrue(holidayRepository.count() >= 1);
        assertTrue(personalTaskRepository.count() >= 2);
        assertTrue(projectMemberRepository.count() >= 2);

        assertFalse(organizationService.getDepartments().isEmpty());
        assertFalse(organizationService.getMembers(null).isEmpty());
        assertFalse(holidayService.getAdminHolidays(false).isEmpty());
        assertNotNull(noticeService.getRecentForHome().get("notices"));
    }

    @Test
    void h2DatabaseLoginSetsUnifiedUserSessionAndStripsPassword() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        request.setSession(session);

        Map<String, Object> res = authService.login(new LoginRequest("admin", "admin"), request, session);
        assertEquals("true", res.get("Success"));

        Object sessionUser = session.getAttribute(SecuritySessionHelper.SESSION_USER_KEY);
        assertNotNull(sessionUser);
        assertInstanceOf(UserVO.class, sessionUser);
        UserVO user = (UserVO) sessionUser;
        assertEquals("admin", user.getId());
        assertEquals("관리자", user.getName());
        assertEquals("관리팀", user.getDepartment());
        assertNull(user.getUserPw(), "Session UserVO must not retain password");

        assertFalse(taskService.getMyTasks(user).isEmpty());
        assertFalse(taskService.getMyProjects(user).isEmpty());
    }

    @Test
    void springSecurityFilterChainEnforcesAuthAndAdminRbac() throws Exception {
        // 1) 미인증 일반 페이지 -> 로그인 페이지 리다이렉트
        mockMvc.perform(get("/home"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        // 2) 미인증 API 요청 -> 401 JSON
        mockMvc.perform(post("/notice/noticeLoad")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("ERR-401"));

        // 3) 일반 사용자의 관리자 페이지 접근 -> /home 리다이렉트
        SessionUserPrincipal normalPrincipal = new SessionUserPrincipal(
                UserVO.builder().userId("dev2").userName("이코딩").department("개발팀").position("사원").build());
        mockMvc.perform(get("/adminOrganization").with(user(normalPrincipal)))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/home"));

        // 4) 일반 사용자의 관리자 API 접근 -> 403 JSON
        mockMvc.perform(post("/api/admin/departments")
                        .with(user(normalPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\":\"보안팀\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ERR-403"));

        // 5) 관리자의 관리자 API 접근 -> 정상 응답 (200)
        SessionUserPrincipal adminPrincipal = new SessionUserPrincipal(
                UserVO.builder().userId("admin").userName("관리자").department("관리팀").position("관리자").build());
        mockMvc.perform(get("/api/admin/holidays").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        // 6) @Valid 입력 검증 실패 -> 400 JSON (ERR-400-VALID)
        mockMvc.perform(post("/api/admin/departments")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ERR-400-VALID"));
    }

    @Test
    void rootReactSpaRoutingAndStaticProfileAssetsWorkInJarMode() throws Exception {
        // 루트 및 로그인 경로는 React index.html로 포워딩
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

        mockMvc.perform(get("/login"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

        // 기존 /app 북마크 경로는 루트로 리다이렉트
        mockMvc.perform(get("/app"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/"));

        // classpath:/public/resources/profileimg/ 이관된 프로필 이미지 정상 서빙
        mockMvc.perform(get("/resources/profileimg/admin.jpg"))
                .andExpect(status().isOk());
    }
}
