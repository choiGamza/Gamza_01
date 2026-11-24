package com.spring.organization.dto;

public record MyProfileUpdateRequest(
        String userPw,
        String phonenum,
        String address,
        String email
) {
}
