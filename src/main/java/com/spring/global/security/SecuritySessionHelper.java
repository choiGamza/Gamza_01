package com.spring.global.security;

import com.spring.vo.UserVO;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

/**
 * Spring Security Context와 기존 JSP EL(${user})용 HttpSession을 함께 동기화하는 유틸리티
 */
public final class SecuritySessionHelper {

    public static final String SESSION_USER_KEY = "user";

    private SecuritySessionHelper() {
    }

    public static void authenticate(UserVO user, HttpSession session) {
        SessionUserPrincipal principal = new SessionUserPrincipal(user);
        Authentication auth = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);

        if (session != null) {
            session.setAttribute(SESSION_USER_KEY, user);
            session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        }
    }

    public static void clear(HttpSession session) {
        SecurityContextHolder.clearContext();
        if (session != null) {
            session.removeAttribute(SESSION_USER_KEY);
            session.removeAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        }
    }

    public static UserVO resolveUser(SessionUserPrincipal principal, HttpSession session) {
        if (principal != null && principal.getUser() != null) {
            return principal.getUser();
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof SessionUserPrincipal p && p.getUser() != null) {
            return p.getUser();
        }
        if (session != null && session.getAttribute(SESSION_USER_KEY) instanceof UserVO vo) {
            return vo;
        }
        return null;
    }
}
