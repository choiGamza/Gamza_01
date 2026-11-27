package com.spring.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MemberRoleUpdateRequest(
        @NotBlank(message = "부서를 입력해 주세요.")
        @Size(max = 50)
        String department,

        @NotBlank(message = "직급을 입력해 주세요.")
        @Size(max = 50)
        String position,

        @Size(max = 50)
        String userName,

        @Size(max = 10)
        String sex,

        @Size(max = 30)
        String registernum,

        @Size(max = 30)
        String phonenum,

        @Size(max = 255)
        String address,

        @Size(max = 100)
        String email,

        @Size(max = 100)
        String userPw
) {
}
