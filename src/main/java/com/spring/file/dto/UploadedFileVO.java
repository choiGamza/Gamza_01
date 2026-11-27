package com.spring.file.dto;

public record UploadedFileVO(
        Long id,
        String targetType,
        String targetId,
        String originalName,
        String contentType,
        long fileSize,
        String fileSizeLabel,
        boolean image,
        String url,
        String downloadUrl,
        String uploaderId,
        String uploaderName,
        String createdAt
) {
}
