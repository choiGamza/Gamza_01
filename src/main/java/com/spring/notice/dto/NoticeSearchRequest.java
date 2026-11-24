package com.spring.notice.dto;

public record NoticeSearchRequest(
        String searchType,
        String keyword,
        Integer page,
        Integer size
) {
}
