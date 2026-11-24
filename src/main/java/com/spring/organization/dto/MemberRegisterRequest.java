package com.spring.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MemberRegisterRequest(
        @NotBlank(message = "아이디를 입력해 주세요.")
        @Size(max = 50, message = "아이디는 50자 이내로 입력해 주세요.")
        String userId,

        @NotBlank(message = "비밀번호를 입력해 주세요.")
        @Size(min = 4, max = 100, message = "비밀번호는 4~100자 이내로 입력해 주세요.")
        String userPw,

        @NotBlank(message = "이름을 입력해 주세요.")
        @Size(max = 50, message = "이름은 50자 이내로 입력해 주세요.")
        String userName,

        String department,
        String position,
        String sex,
        String registernum,
        String phonenum,
        String address,
        String email
) {
}
