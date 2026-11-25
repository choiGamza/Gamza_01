package com.spring.bo;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Spring Boot 단일 포트(8080)에서 React SPA 빌드(/app/**)를 서빙하기 위한 포워딩 컨트롤러.
 * 정적 에셋(/app/assets/*.js, *.css)은 확장자('.')가 있으므로 ResourceHandler가 직접 처리하고,
 * 확장자가 없는 클라이언트 라우트(/app/home, /app/notice 등)만 index.html로 포워딩합니다.
 */
@Controller
public class SpaForwardController {

    @GetMapping({"/app", "/app/", "/app/{path:[^\\.]*}"})
    public String forwardReactSpa() {
        return "forward:/app/index.html";
    }
}
