package com.spring.auth;

import com.spring.auth.dto.FindPasswordRequest;
import com.spring.auth.dto.LoginRequest;
import com.spring.domain.entity.Member;
import com.spring.domain.repository.MemberRepository;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.vo.UserVO;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    public static final String SESSION_USER_KEY = SecuritySessionHelper.SESSION_USER_KEY;

    private static final String TEMP_PW_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private static final int TEMP_PW_LENGTH = 10;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final MemberRepository memberRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${auth.temp-admin.enabled:false}")
    private boolean tempAdminEnabled;

    @Value("${auth.temp-admin.id:admin}")
    private String tempAdminId;

    @Value("${auth.temp-admin.pw:admin}")
    private String tempAdminPw;

    @Value("${mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${mail.username:}")
    private String mailFrom;

    @Transactional(readOnly = true)
    public UserVO refreshSessionUser(UserVO sessionUser, HttpSession session) {
        if (sessionUser == null || sessionUser.getUserId() == null || sessionUser.getUserId().isBlank()) {
            return sessionUser;
        }
        try {
            Member latest = memberRepository.findByUserIdAndDeleteFlag(sessionUser.getUserId(), 0).orElse(null);
            if (latest == null) {
                return sessionUser;
            }
            UserVO latestVo = latest.toVO(false);
            fillDefaultProfile(latestVo);
            SecuritySessionHelper.authenticate(latestVo, session);
            return latestVo;
        } catch (DataAccessException e) {
            log.debug("세션 사용자 최신화 DB 조회 생략 ({}): {}", e.getClass().getSimpleName(), e.getMessage());
            return sessionUser;
        }
    }

    @Transactional
    public Map<String, Object> login(LoginRequest req, HttpServletRequest request, HttpSession session) {
        String userId = req != null && req.userId() != null ? req.userId().trim() : "";
        String userPw = req != null && req.userPw() != null ? req.userPw() : "";

        if (userId.isEmpty() || userPw.isEmpty()) {
            SecuritySessionHelper.clear(session);
            return fail("아이디와 비밀번호를 입력해 주세요.");
        }

        try {
            Member dbMember = memberRepository.findByUserIdAndDeleteFlag(userId, 0).orElse(null);
            return authenticateDbUser(dbMember, userPw, request, session);
        } catch (DataAccessException e) {
            log.warn("DB 인증 조회 실패 ({}): {}", e.getClass().getSimpleName(), e.getMessage());
            if (tempAdminEnabled) {
                return authenticateTempAdmin(userId, userPw, request, session);
            }
            SecuritySessionHelper.clear(session);
            return fail("데이터베이스 연결에 실패했습니다. 관리자에게 문의해 주세요.");
        }
    }

    private Map<String, Object> authenticateDbUser(Member dbMember, String rawPw,
                                                   HttpServletRequest request, HttpSession session) {
        if (dbMember == null || dbMember.getUserPw() == null) {
            SecuritySessionHelper.clear(session);
            return fail("아이디 또는 비밀번호가 올바르지 않습니다.");
        }

        String storedPw = dbMember.getUserPw();
        boolean matched;

        if (isBcryptHash(storedPw)) {
            matched = passwordEncoder.matches(rawPw, storedPw);
        } else {
            // 기존 평문 비밀번호 DB 호환: 일치 시 BCrypt 해시로 자동 마이그레이션
            matched = storedPw.equals(rawPw);
            if (matched) {
                upgradePlaintextPassword(dbMember, rawPw);
            }
        }

        if (!matched) {
            SecuritySessionHelper.clear(session);
            return fail("아이디 또는 비밀번호가 올바르지 않습니다.");
        }

        UserVO sessionVo = dbMember.toVO(false);
        fillDefaultProfile(sessionVo);
        rotateSessionIdIfPossible(request);
        SecuritySessionHelper.authenticate(sessionVo, session);

        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", sessionVo);
        return result;
    }

    private Map<String, Object> authenticateTempAdmin(String userId, String userPw,
                                                      HttpServletRequest request, HttpSession session) {
        if (tempAdminId != null && tempAdminId.equals(userId) && tempAdminPw != null && tempAdminPw.equals(userPw)) {
            log.warn("DB 미연결 상태이므로 개발용 임시 계정({})으로 로그인합니다.", tempAdminId);
            UserVO adminUser = UserVO.builder()
                    .seq(1)
                    .userId(tempAdminId)
                    .userName("관리자")
                    .department("관리팀")
                    .position("관리자")
                    .profileimg("false")
                    .deleteFlag(0)
                    .build();
            rotateSessionIdIfPossible(request);
            SecuritySessionHelper.authenticate(adminUser, session);

            Map<String, Object> result = new HashMap<>();
            result.put("Success", "true");
            result.put("data", adminUser);
            return result;
        }
        SecuritySessionHelper.clear(session);
        return fail("아이디 또는 비밀번호가 올바르지 않습니다.");
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> findPassword(FindPasswordRequest req) {
        String userId = req != null && req.userId() != null ? req.userId().trim() : "";
        String userName = req != null && req.userName() != null ? req.userName().trim() : "";
        String email = req != null && req.email() != null ? req.email().trim() : "";

        if (userId.isEmpty() || userName.isEmpty() || email.isEmpty()) {
            return fail("아이디, 이름, 이메일을 모두 입력해 주세요.");
        }

        Member matchedMember;
        try {
            matchedMember = memberRepository
                    .findByUserIdAndUserNameAndEmailAndDeleteFlag(userId, userName, email, 0)
                    .orElse(null);
        } catch (DataAccessException e) {
            log.warn("비밀번호 찾기 DB 조회 실패: {}", e.getMessage());
            return fail("데이터베이스 연결 후 이용해 주세요.");
        }

        if (matchedMember == null) {
            return fail("일치하는 계정 정보를 찾을 수 없습니다.");
        }

        JavaMailSender mailSender = mailSenderProvider != null ? mailSenderProvider.getIfAvailable() : null;
        if (!mailEnabled || mailSender == null) {
            return fail("메일 발송 설정이 비활성화되어 있습니다. 관리자에게 문의해 주세요.");
        }

        String tempPassword = generateTempPassword();
        matchedMember.changePassword(passwordEncoder.encode(tempPassword));
        memberRepository.save(matchedMember);

        SimpleMailMessage mailMessage = new SimpleMailMessage();
        if (mailFrom != null && !mailFrom.trim().isEmpty()) {
            mailMessage.setFrom(mailFrom.trim());
        }
        mailMessage.setTo(email);
        mailMessage.setSubject("[Gamza WorkSpace] 임시 비밀번호 안내");
        mailMessage.setText(userName + "님의 임시 비밀번호는 " + tempPassword + " 입니다.\n로그인 후 반드시 비밀번호를 변경해 주세요.");
        mailSender.send(mailMessage);

        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("message", "등록된 이메일로 임시 비밀번호가 발송되었습니다.");
        return result;
    }

    private void upgradePlaintextPassword(Member member, String rawPw) {
        try {
            member.changePassword(passwordEncoder.encode(rawPw));
            memberRepository.save(member);
            log.info("기존 평문 비밀번호 계정을 BCrypt 해시로 자동 전환했습니다: userId={}", member.getUserId());
        } catch (DataAccessException e) {
            log.warn("BCrypt 자동 전환 저장 실패: {}", e.getMessage());
        }
    }

    private void fillDefaultProfile(UserVO user) {
        boolean isAdmin = "admin".equalsIgnoreCase(user.getUserId());
        if (user.getDepartment() == null || user.getDepartment().isBlank()) {
            user.setDepartment(isAdmin ? "관리팀" : "미지정");
        }
        if (user.getPosition() == null || user.getPosition().isBlank()) {
            user.setPosition(isAdmin ? "관리자" : "사원");
        }
        if (user.getProfileimg() == null || user.getProfileimg().isBlank()) {
            user.setProfileimg("false");
        }
    }

    private boolean isBcryptHash(String password) {
        return password != null
                && password.length() >= 59
                && (password.startsWith("$2a$") || password.startsWith("$2b$") || password.startsWith("$2y$"));
    }

    private String generateTempPassword() {
        StringBuilder sb = new StringBuilder(TEMP_PW_LENGTH);
        for (int i = 0; i < TEMP_PW_LENGTH; i++) {
            sb.append(TEMP_PW_CHARS.charAt(SECURE_RANDOM.nextInt(TEMP_PW_CHARS.length())));
        }
        return sb.toString();
    }

    private void rotateSessionIdIfPossible(HttpServletRequest request) {
        if (request != null && request.getSession(false) != null) {
            request.changeSessionId();
        }
    }

    private Map<String, Object> fail(String message) {
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "false");
        result.put("message", message);
        return result;
    }
}
