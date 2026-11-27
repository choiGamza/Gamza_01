package com.spring.domain.entity;

import com.spring.vo.UserVO;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

@Entity
@Table(name = "`user`")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer seq;

    @Column(name = "user_id", nullable = false, unique = true, length = 50)
    private String userId;

    @Column(name = "user_pw", nullable = false, length = 100)
    private String userPw;

    @Column(name = "user_name", nullable = false, length = 50)
    private String userName;

    @Column(length = 50)
    private String department;

    @Column(length = 50)
    private String position;

    @Column(length = 10)
    private String sex;

    @Column(length = 30)
    private String registernum;

    @Column(length = 30)
    private String phonenum;

    @Column(length = 255)
    private String address;

    @Column(length = 100)
    private String email;

    @Column(length = 255)
    private String profileimg;

    @Column(name = "create_date")
    private LocalDateTime createDate;

    @Column(name = "delete_flag", nullable = false)
    private int deleteFlag;

    @PrePersist
    protected void onCreate() {
        if (this.createDate == null) {
            this.createDate = LocalDateTime.now();
        }
        if (this.department == null || this.department.isBlank()) {
            this.department = "미지정";
        }
        if (this.position == null || this.position.isBlank()) {
            this.position = "사원";
        }
        if (this.profileimg == null || this.profileimg.isBlank()) {
            this.profileimg = "false";
        }
    }

    public void changePassword(String encodedPassword) {
        this.userPw = encodedPassword;
    }

    public void changeRole(String department, String position) {
        this.department = department;
        this.position = position;
    }

    public void updateByAdmin(
            String userName,
            String department,
            String position,
            String sex,
            String registernum,
            String phonenum,
            String address,
            String email,
            String encodedPassword
    ) {
        if (userName != null && !userName.isBlank()) {
            this.userName = userName.trim();
        }
        if (department != null && !department.isBlank()) {
            this.department = department.trim();
        }
        if (position != null && !position.isBlank()) {
            this.position = position.trim();
        }
        if (sex != null) {
            this.sex = sex.trim();
        }
        if (registernum != null) {
            this.registernum = registernum.trim();
        }
        if (phonenum != null) {
            this.phonenum = phonenum.trim();
        }
        if (address != null) {
            this.address = address.trim();
        }
        if (email != null) {
            this.email = email.trim();
        }
        if (encodedPassword != null && !encodedPassword.isBlank()) {
            this.userPw = encodedPassword;
        }
    }

    public void changeProfileImg(String profileimg) {
        this.profileimg = (profileimg == null || profileimg.isBlank()) ? "false" : profileimg.trim();
    }

    public void updateProfile(String encodedPassword, String phonenum, String address, String email) {
        if (encodedPassword != null && !encodedPassword.isBlank()) {
            this.userPw = encodedPassword;
        }
        this.phonenum = phonenum;
        this.address = address;
        this.email = email;
    }

    public void softDelete() {
        this.deleteFlag = 1;
    }

    public UserVO toVO(boolean includePassword) {
        Date legacyDate = this.createDate != null
                ? Date.from(this.createDate.atZone(ZoneId.systemDefault()).toInstant())
                : null;
        return UserVO.builder()
                .seq(this.seq != null ? this.seq : 0)
                .userId(this.userId)
                .userPw(includePassword ? this.userPw : null)
                .userName(this.userName)
                .department(this.department)
                .position(this.position)
                .sex(this.sex)
                .registernum(this.registernum)
                .phonenum(this.phonenum)
                .address(this.address)
                .email(this.email)
                .profileimg(this.profileimg)
                .createDate(legacyDate)
                .deleteFlag(this.deleteFlag)
                .build();
    }
}
