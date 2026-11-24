package com.spring.vo;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Builder
@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserVO {

    private int seq;
    private String userId;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String userPw;

    private String userName;
    private String department;
    private String position;
    private String sex;
    private String registernum;
    private String phonenum;
    private String address;
    private String email;
    private String profileimg;
    private Date createDate;
    private int deleteFlag;

    /**
     * 기존 JSP EL(${user.id}) 호환용 getter
     */
    @JsonIgnore
    public String getId() {
        return this.userId;
    }

    /**
     * 기존 JSP EL(${user.name}) 호환용 getter
     */
    @JsonIgnore
    public String getName() {
        return this.userName;
    }

    /**
     * 기존 JSP EL(${user.pw}) 호환용 getter (빈 문자열 반환하여 해시 노출 방지)
     */
    @JsonIgnore
    public String getPw() {
        return "";
    }
}
