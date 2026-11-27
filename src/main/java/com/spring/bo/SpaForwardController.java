package com.spring.bo;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Spring Boot 단일 포트(8080) 루트('/')에서 React SPA를 직접 서빙하기 위한 포워딩 컨트롤러.
 * 정적 에셋(/assets/*.js, *.css, /resources/**)은 Spring Boot ResourceHandler가 직접 처리하고,
 * React Router 클라이언트 경로들은 /index.html로 포워딩합니다.
 */
@Controller
public class SpaForwardController {

    @GetMapping({
            "/",
            "/login",
            "/home",
            "/calendar",
            "/approvals",
            "/userOrganization",
            "/adminOrganization",
            "/adminRegister",
            "/notice",
            "/userHolidayApply",
            "/userHolidayCheck",
            "/adminHoliday",
            "/userAttendance",
            "/adminAttendance",
            "/userTeamSchedule",
            "/userTask",
            "/chatting"
    })
    public String forwardReactSpa() {
        return "forward:/index.html";
    }

    /** 기존 /app 경로 북마크 호환 리다이렉트 */
    @GetMapping({"/app", "/app/", "/app/{path:[^\\.]*}"})
    public String redirectLegacyAppPath() {
        return "redirect:/";
    }
}
