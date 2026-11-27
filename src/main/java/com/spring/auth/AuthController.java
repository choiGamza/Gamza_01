package com.spring.auth;

import com.spring.auth.dto.FindPasswordRequest;
import com.spring.auth.dto.LoginRequest;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.global.response.ApiResponse;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "Auth", description = "로그인, 로그아웃, 비밀번호 찾기 및 현재 사용자 조회 API")
@RestController
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "로그인")
    @PostMapping("/login/loginStart")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req,
                                     HttpServletRequest request,
                                     HttpSession session) {
        return authService.login(req, request, session);
    }

    @Operation(summary = "비밀번호 찾기(임시 비밀번호 메일 발송)")
    @PostMapping("/login/findPassword")
    public ResponseEntity<Map<String, Object>> findPassword(@Valid @RequestBody FindPasswordRequest req) {
        return ResponseEntity.ok(authService.findPassword(req));
    }

    @Operation(summary = "현재 로그인 사용자 정보 조회")
    @GetMapping("/api/auth/me")
    public ApiResponse<UserVO> me(@AuthenticationPrincipal SessionUserPrincipal principal,
                                  HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        if (user == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return ApiResponse.ok(authService.refreshSessionUser(user, session));
    }

    @Operation(summary = "로그아웃 (REST)")
    @PostMapping("/api/auth/logout")
    public ApiResponse<Void> logout(HttpSession session) {
        SecuritySessionHelper.clear(session);
        if (session != null) {
            session.invalidate();
        }
        return ApiResponse.okMessage("로그아웃되었습니다.");
    }
}
