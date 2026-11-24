package com.spring.chatting_room.config;

import com.spring.global.security.SecuritySessionHelper;
import com.spring.vo.UserVO;
import jakarta.servlet.http.HttpSession;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

/**
 * WebSocket 핸드셰이크 시 로그인된 HTTP 세션을 검증하고 사용자 정보를 WebSocket 세션 속성에 복사합니다.
 */
@Slf4j
public class WebSocketAuthHandshakeInterceptor implements HandshakeInterceptor {

    public static final String ATTR_USER = "user";
    public static final String ATTR_USER_ID = "userId";
    public static final String ATTR_USERNAME = "username";
    public static final String ATTR_DEPARTMENT = "department";

    @Override
    public boolean beforeHandshake(ServerHttpRequest request,
                                   ServerHttpResponse response,
                                   WebSocketHandler wsHandler,
                                   Map<String, Object> attributes) {
        if (request instanceof ServletServerHttpRequest servletRequest) {
            HttpSession httpSession = servletRequest.getServletRequest().getSession(false);
            UserVO user = SecuritySessionHelper.resolveUser(null, httpSession);
            if (user != null) {
                String displayName = (user.getUserName() != null && !user.getUserName().isBlank())
                        ? user.getUserName()
                        : user.getUserId();
                attributes.put(ATTR_USER, user);
                attributes.put(ATTR_USER_ID, user.getUserId());
                attributes.put(ATTR_USERNAME, displayName);
                if (user.getDepartment() != null) {
                    attributes.put(ATTR_DEPARTMENT, user.getDepartment());
                }
                return true;
            }
        }

        log.warn("미인증 WebSocket 핸드셰이크 요청 차단: uri={}", request.getURI());
        response.setStatusCode(HttpStatus.UNAUTHORIZED);
        return false;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request,
                               ServerHttpResponse response,
                               WebSocketHandler wsHandler,
                               Exception exception) {
        // no-op
    }
}
