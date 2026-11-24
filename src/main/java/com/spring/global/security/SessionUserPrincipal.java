package com.spring.global.security;

import com.spring.vo.UserVO;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serial;
import java.util.Collection;
import java.util.List;

/**
 * Spring Security 6 인증 주체 (HttpSession에 저장되는 UserVO 래핑)
 */
public class SessionUserPrincipal implements UserDetails {

    @Serial
    private static final long serialVersionUID = 1L;

    private final UserVO user;
    private final String password;

    public SessionUserPrincipal(UserVO user) {
        this(user, "");
    }

    public SessionUserPrincipal(UserVO user, String password) {
        this.user = user;
        this.password = password != null ? password : "";
    }

    public UserVO getUser() {
        return user;
    }

    public boolean isAdmin() {
        return user != null && "admin".equalsIgnoreCase(user.getUserId());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        if (isAdmin()) {
            return List.of(
                    new SimpleGrantedAuthority("ROLE_ADMIN"),
                    new SimpleGrantedAuthority("ROLE_USER")
            );
        }
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return user != null ? user.getUserId() : "";
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return user != null && user.getDeleteFlag() == 0;
    }
}
