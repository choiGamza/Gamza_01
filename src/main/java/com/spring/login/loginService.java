package com.spring.login;

import com.spring.mapper.loginMapper;
import com.spring.vo.UserVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import javax.servlet.http.HttpSession;
import java.util.HashMap;
import java.util.Map;

@Service
public class loginService {

    // TODO: DB 연동 및 계정 시스템 재구축 전 임시 고정 계정
    private static final String TEMP_ADMIN_ID = "admin";
    private static final String TEMP_ADMIN_PW = "admin";

    @Autowired(required = false)
    loginMapper mapper;

    @Autowired(required = false)
    private JavaMailSender mailSenderObj;

    public Map<String, Object> login(Map<String, Object> map, HttpSession session) {
        Map<String, Object> result = new HashMap<String, Object>();

        String userId = map != null && map.get("userId") != null ? String.valueOf(map.get("userId")) : "";
        String userPw = map != null && map.get("userPw") != null ? String.valueOf(map.get("userPw")) : "";

        if (TEMP_ADMIN_ID.equals(userId) && TEMP_ADMIN_PW.equals(userPw)) {
            UserVO adminUser = UserVO.builder()
                    .seq(1)
                    .userId(TEMP_ADMIN_ID)
                    .userName("admin")
                    .deleteFlag(0)
                    .build();
            session.setAttribute("userInfo", adminUser);
            result.put("Success", "true");
        } else {
            session.removeAttribute("userInfo");
            result.put("Success", "false");
        }
        return result;
    }

    public Map<String, Object> findPassword(UserVO vo) {
        Map<String, Object> result = new HashMap<String, Object>();
        // TODO: DB 및 메일 설정 연동 후 비밀번호 재설정 로직 재구현
        result.put("Success", "false");
        result.put("message", "계정 시스템 재구성 중입니다.");
        return result;
    }
}
