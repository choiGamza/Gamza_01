package com.spring.file.controller;

import com.spring.file.dto.UploadedFileVO;
import com.spring.file.service.FileStorageService;
import com.spring.global.response.ApiResponse;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Tag(name = "File", description = "파일 첨부 · 이미지 업로드 · 다운로드 · 관리자 전용 사원 프로필 사진 API")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService fileStorageService;

    @Operation(summary = "대상별 첨부파일 목록 조회 (NOTICE / PROJECT / PROFILE)")
    @GetMapping("/files")
    public ApiResponse<List<UploadedFileVO>> listFiles(
            @RequestParam("targetType") String targetType,
            @RequestParam("targetId") String targetId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(fileStorageService.listFiles(targetType, targetId, user));
    }

    @Operation(summary = "게시글 파일·이미지 다중 첨부 (작성자 또는 관리자)")
    @PostMapping(value = "/files/notice/{bid}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<List<UploadedFileVO>> uploadNoticeFiles(
            @PathVariable("bid") int bid,
            @RequestPart("files") List<MultipartFile> files,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(fileStorageService.uploadNoticeFiles(bid, files, user));
    }

    @Operation(summary = "팀 프로젝트 자료실 파일·이미지 다중 첨부 (참여 멤버 또는 관리자)")
    @PostMapping(value = "/files/project/{number}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<List<UploadedFileVO>> uploadProjectFiles(
            @PathVariable("number") int projectNumber,
            @RequestPart("files") List<MultipartFile> files,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(fileStorageService.uploadProjectFiles(projectNumber, files, user));
    }

    @Operation(summary = "전자결재 문서 증빙 파일·이미지 다중 첨부 (기안자 또는 관리자)")
    @PostMapping(value = "/files/approval/{documentId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<List<UploadedFileVO>> uploadApprovalFiles(
            @PathVariable("documentId") long documentId,
            @RequestPart("files") List<MultipartFile> files,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(fileStorageService.uploadApprovalFiles(documentId, files, user));
    }

    @Operation(summary = "사원 프로필 사진 업로드 (관리자 전용)")
    @PostMapping(value = "/admin/members/{userId}/profile-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UserVO> uploadMemberProfileImage(
            @PathVariable("userId") String targetUserId,
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO adminUser = SecuritySessionHelper.resolveUser(principal, session);
        UserVO updated = fileStorageService.uploadMemberProfileImage(targetUserId, file, adminUser);
        if (adminUser != null && adminUser.getUserId().equals(updated.getUserId())) {
            adminUser.setProfileimg(updated.getProfileimg());
            SecuritySessionHelper.authenticate(adminUser, session);
        }
        return ApiResponse.ok(updated);
    }

    @Operation(summary = "사원 프로필 사진 기본 이미지로 초기화 (관리자 전용)")
    @DeleteMapping("/admin/members/{userId}/profile-image")
    public ApiResponse<UserVO> resetMemberProfileImage(
            @PathVariable("userId") String targetUserId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO adminUser = SecuritySessionHelper.resolveUser(principal, session);
        UserVO updated = fileStorageService.resetMemberProfileImage(targetUserId, adminUser);
        if (adminUser != null && adminUser.getUserId().equals(updated.getUserId())) {
            adminUser.setProfileimg(updated.getProfileimg());
            SecuritySessionHelper.authenticate(adminUser, session);
        }
        return ApiResponse.ok(updated);
    }

    @Operation(summary = "첨부 이미지·파일 인라인 보기")
    @GetMapping("/files/{id}/view")
    public ResponseEntity<Resource> viewFile(
            @PathVariable("id") Long fileId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        FileStorageService.LoadedFile loaded = fileStorageService.loadFile(fileId, user);
        MediaType mediaType = parseMediaTypeSafe(loaded.meta().getContentType());

        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline()
                                .filename(loaded.meta().getOriginalName(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .body(loaded.resource());
    }

    @Operation(summary = "첨부파일 다운로드 (원본 파일명 유지)")
    @GetMapping("/files/{id}/download")
    public ResponseEntity<Resource> downloadFile(
            @PathVariable("id") Long fileId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        FileStorageService.LoadedFile loaded = fileStorageService.loadFile(fileId, user);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(loaded.meta().getOriginalName(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .body(loaded.resource());
    }

    @Operation(summary = "첨부파일 삭제 (업로더 또는 관리자)")
    @DeleteMapping("/files/{id}")
    public ApiResponse<Void> deleteFile(
            @PathVariable("id") Long fileId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        fileStorageService.deleteFile(fileId, user);
        return ApiResponse.okMessage("첨부파일이 삭제되었습니다.");
    }

    private MediaType parseMediaTypeSafe(String raw) {
        try {
            return raw != null ? MediaType.parseMediaType(raw) : MediaType.APPLICATION_OCTET_STREAM;
        } catch (Exception e) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }
}
