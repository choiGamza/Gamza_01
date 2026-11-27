package com.spring.file.service;

import com.spring.domain.entity.ApprovalDocument;
import com.spring.domain.entity.ChatRoom;
import com.spring.domain.entity.Member;
import com.spring.domain.entity.Notice;
import com.spring.domain.entity.UploadedFile;
import com.spring.domain.repository.ApprovalDocumentRepository;
import com.spring.domain.repository.ApprovalLineRepository;
import com.spring.domain.repository.ApprovalReferenceRepository;
import com.spring.domain.repository.ChatRoomMemberRepository;
import com.spring.domain.repository.ChatRoomRepository;
import com.spring.domain.repository.MemberRepository;
import com.spring.domain.repository.NoticeRepository;
import com.spring.domain.repository.ProjectMemberRepository;
import com.spring.domain.repository.UploadedFileRepository;
import com.spring.file.dto.UploadedFileVO;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.vo.UserVO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
public class FileStorageService {

    public static final String TARGET_NOTICE = "NOTICE";
    public static final String TARGET_PROJECT = "PROJECT";
    public static final String TARGET_PROFILE = "PROFILE";
    public static final String TARGET_APPROVAL = "APPROVAL";
    public static final String TARGET_CHAT = "CHAT";

    private static final long MAX_GENERAL_FILE_BYTES = 20L * 1024 * 1024; // 20MB
    private static final long MAX_PROFILE_IMAGE_BYTES = 5L * 1024 * 1024; // 5MB
    private static final long MAX_CHAT_IMAGE_BYTES = 10L * 1024 * 1024; // 10MB
    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
            "exe", "bat", "cmd", "sh", "com", "msi", "dll", "jsp", "jspx", "php", "asp", "aspx", "ps1", "vbs"
    );
    private static final Set<String> IMAGE_EXTENSIONS = Set.of(
            "jpg", "jpeg", "png", "gif", "webp"
    );
    private static final Set<String> DEFAULT_SIMPSON_ACCOUNTS = Set.of("admin", "dev1", "dev2", "plan1");
    private static final DateTimeFormatter CREATED_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final UploadedFileRepository uploadedFileRepository;
    private final NoticeRepository noticeRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final MemberRepository memberRepository;
    private final ApprovalDocumentRepository approvalDocumentRepository;
    private final ApprovalLineRepository approvalLineRepository;
    private final ApprovalReferenceRepository approvalReferenceRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final Path uploadRoot;

    public FileStorageService(
            UploadedFileRepository uploadedFileRepository,
            NoticeRepository noticeRepository,
            ProjectMemberRepository projectMemberRepository,
            MemberRepository memberRepository,
            ApprovalDocumentRepository approvalDocumentRepository,
            ApprovalLineRepository approvalLineRepository,
            ApprovalReferenceRepository approvalReferenceRepository,
            ChatRoomRepository chatRoomRepository,
            ChatRoomMemberRepository chatRoomMemberRepository,
            @Value("${file.upload-dir:./uploads}") String uploadDir) {
        this.uploadedFileRepository = uploadedFileRepository;
        this.noticeRepository = noticeRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.memberRepository = memberRepository;
        this.approvalDocumentRepository = approvalDocumentRepository;
        this.approvalLineRepository = approvalLineRepository;
        this.approvalReferenceRepository = approvalReferenceRepository;
        this.chatRoomRepository = chatRoomRepository;
        this.chatRoomMemberRepository = chatRoomMemberRepository;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<UploadedFileVO> listFiles(String targetType, String targetId, UserVO user) {
        requireLogin(user);
        String safeType = normalizeTargetType(targetType);
        if (targetId == null || targetId.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "조회 대상 ID가 필요합니다.");
        }
        if (TARGET_PROJECT.equals(safeType)) {
            int projectNum = parseInt(targetId, "프로젝트 번호가 올바르지 않습니다.");
            requireProjectAccess(projectNum, user);
        } else if (TARGET_APPROVAL.equals(safeType)) {
            long docId = parseLong(targetId, "결재 문서 ID가 올바르지 않습니다.");
            requireApprovalAccess(docId, user);
        } else if (TARGET_CHAT.equals(safeType)) {
            long roomId = parseLong(targetId, "채팅방 ID가 올바르지 않습니다.");
            requireChatRoomAccess(roomId, user);
        }
        return uploadedFileRepository.findByTargetTypeAndTargetIdOrderByIdAsc(safeType, targetId.trim())
                .stream()
                .map(this::toVO)
                .toList();
    }

    @Transactional
    public List<UploadedFileVO> uploadNoticeFiles(int bid, List<MultipartFile> files, UserVO user) {
        requireLogin(user);
        Notice notice = noticeRepository.findById(bid)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 게시글입니다."));
        if (!isAdmin(user) && !user.getUserId().equals(notice.getName())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "게시글 작성자 또는 관리자만 파일을 첨부할 수 있습니다.");
        }
        return storeMultipleFiles(TARGET_NOTICE, String.valueOf(bid), files, user);
    }

    @Transactional
    public List<UploadedFileVO> uploadProjectFiles(int projectNumber, List<MultipartFile> files, UserVO user) {
        requireLogin(user);
        requireProjectAccess(projectNumber, user);
        return storeMultipleFiles(TARGET_PROJECT, String.valueOf(projectNumber), files, user);
    }

    @Transactional
    public List<UploadedFileVO> uploadApprovalFiles(long documentId, List<MultipartFile> files, UserVO user) {
        requireLogin(user);
        ApprovalDocument doc = approvalDocumentRepository.findById(documentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 결재 문서입니다."));
        if (!isAdmin(user) && !user.getUserId().equals(doc.getDrafterId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "기안자 본인 또는 관리자만 증빙 파일을 첨부할 수 있습니다.");
        }
        return storeMultipleFiles(TARGET_APPROVAL, String.valueOf(documentId), files, user);
    }

    /**
     * 메신저 채팅방 이미지 업로드 (참여 멤버 전용, 최대 10MB, 이미지 확장자만 허용)
     */
    @Transactional
    public UploadedFileVO uploadChatImage(long roomId, MultipartFile file, UserVO user) {
        requireLogin(user);
        requireChatRoomAccess(roomId, user);
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "전송할 이미지 파일을 선택해 주세요.");
        }
        if (file.getSize() > MAX_CHAT_IMAGE_BYTES) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "채팅 이미지는 최대 10MB까지 전송할 수 있습니다.");
        }

        String originalName = sanitizeOriginalName(file.getOriginalFilename());
        String ext = extractExtension(originalName);
        String contentType = resolveContentType(file.getContentType(), ext);
        if (!contentType.startsWith("image/") || !IMAGE_EXTENSIONS.contains(ext)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "채팅 이미지는 JPG, PNG, GIF, WEBP 형식만 전송할 수 있습니다.");
        }

        UploadedFile saved = savePhysicalAndRecord(
                TARGET_CHAT, String.valueOf(roomId), file, originalName, ext, contentType, user);
        return toVO(saved);
    }

    /**
     * 사원 프로필 사진 업로드 — 관리자 전용
     */
    @Transactional
    public UserVO uploadMemberProfileImage(String targetUserId, MultipartFile file, UserVO adminUser) {
        requireAdmin(adminUser);
        if (targetUserId == null || targetUserId.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "대상 직원 아이디가 필요합니다.");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "업로드할 이미지 파일을 선택해 주세요.");
        }
        if (file.getSize() > MAX_PROFILE_IMAGE_BYTES) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "프로필 이미지는 최대 5MB까지 업로드할 수 있습니다.");
        }

        String originalName = sanitizeOriginalName(file.getOriginalFilename());
        String ext = extractExtension(originalName);
        String contentType = resolveContentType(file.getContentType(), ext);
        if (!contentType.startsWith("image/") || !IMAGE_EXTENSIONS.contains(ext)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "프로필 사진은 JPG, PNG, GIF, WEBP 이미지 형식만 가능합니다.");
        }

        Member member = memberRepository.findByUserIdAndDeleteFlag(targetUserId.trim(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 직원입니다."));

        // 기존 커스텀 프로필 사진 정리
        deleteAllByTarget(TARGET_PROFILE, member.getUserId());

        UploadedFile saved = savePhysicalAndRecord(TARGET_PROFILE, member.getUserId(), file, originalName, ext, contentType, adminUser);
        String avatarUrl = "/api/files/" + saved.getId() + "/view";
        member.changeProfileImg(avatarUrl);
        memberRepository.save(member);

        return member.toVO(false);
    }

    /**
     * 사원 프로필 사진 기본값 복원 — 관리자 전용
     */
    @Transactional
    public UserVO resetMemberProfileImage(String targetUserId, UserVO adminUser) {
        requireAdmin(adminUser);
        if (targetUserId == null || targetUserId.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "대상 직원 아이디가 필요합니다.");
        }
        Member member = memberRepository.findByUserIdAndDeleteFlag(targetUserId.trim(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 직원입니다."));

        deleteAllByTarget(TARGET_PROFILE, member.getUserId());

        String defaultFlag = DEFAULT_SIMPSON_ACCOUNTS.contains(member.getUserId()) ? "true" : "false";
        member.changeProfileImg(defaultFlag);
        memberRepository.save(member);
        return member.toVO(false);
    }

    @Transactional(readOnly = true)
    public LoadedFile loadFile(Long fileId, UserVO user) {
        requireLogin(user);
        UploadedFile meta = uploadedFileRepository.findById(fileId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "첨부파일을 찾을 수 없습니다."));

        if (TARGET_PROJECT.equals(meta.getTargetType())) {
            int projectNum = parseInt(meta.getTargetId(), "프로젝트 정보가 올바르지 않습니다.");
            requireProjectAccess(projectNum, user);
        } else if (TARGET_APPROVAL.equals(meta.getTargetType())) {
            long docId = parseLong(meta.getTargetId(), "결재 문서 정보가 올바르지 않습니다.");
            requireApprovalAccess(docId, user);
        } else if (TARGET_CHAT.equals(meta.getTargetType())) {
            long roomId = parseLong(meta.getTargetId(), "채팅방 정보가 올바르지 않습니다.");
            requireChatRoomAccess(roomId, user);
        }

        Path targetPath = resolveSafePath(meta.getStoredName());
        if (!Files.exists(targetPath) || !Files.isRegularFile(targetPath)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "저장된 파일을 찾을 수 없습니다.");
        }

        try {
            Resource resource = new UrlResource(targetPath.toUri());
            return new LoadedFile(meta, resource);
        } catch (MalformedURLException e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "파일을 읽는 중 오류가 발생했습니다.");
        }
    }

    @Transactional
    public void deleteFile(Long fileId, UserVO user) {
        requireLogin(user);
        UploadedFile meta = uploadedFileRepository.findById(fileId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "첨부파일을 찾을 수 없습니다."));

        if (TARGET_PROFILE.equals(meta.getTargetType())) {
            requireAdmin(user);
        } else if (!isAdmin(user) && !user.getUserId().equals(meta.getUploaderId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "업로더 본인 또는 관리자만 첨부파일을 삭제할 수 있습니다.");
        }

        uploadedFileRepository.delete(meta);
        deletePhysicalQuietly(meta.getStoredName());
    }

    @Transactional
    public void deleteAllByTarget(String targetType, String targetId) {
        List<UploadedFile> list = uploadedFileRepository.findByTargetTypeAndTargetIdOrderByIdAsc(targetType, targetId);
        if (list.isEmpty()) {
            return;
        }
        uploadedFileRepository.deleteAll(list);
        for (UploadedFile file : list) {
            deletePhysicalQuietly(file.getStoredName());
        }
    }

    private List<UploadedFileVO> storeMultipleFiles(String targetType, String targetId,
                                                    List<MultipartFile> files, UserVO user) {
        if (files == null || files.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "첨부할 파일을 선택해 주세요.");
        }
        if (files.size() > 10) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "한 번에 최대 10개 파일까지 첨부할 수 있습니다.");
        }

        List<UploadedFileVO> results = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) continue;
            if (file.getSize() > MAX_GENERAL_FILE_BYTES) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "파일 1개당 최대 20MB까지 업로드할 수 있습니다.");
            }
            String originalName = sanitizeOriginalName(file.getOriginalFilename());
            String ext = extractExtension(originalName);
            if (BLOCKED_EXTENSIONS.contains(ext)) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "보안상 실행 파일(." + ext + ")은 업로드할 수 없습니다.");
            }
            String contentType = resolveContentType(file.getContentType(), ext);
            UploadedFile saved = savePhysicalAndRecord(targetType, targetId, file, originalName, ext, contentType, user);
            results.add(toVO(saved));
        }
        if (results.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "유효한 첨부파일이 없습니다.");
        }
        return results;
    }

    private UploadedFile savePhysicalAndRecord(String targetType, String targetId, MultipartFile file,
                                               String originalName, String ext, String contentType, UserVO user) {
        try {
            Files.createDirectories(uploadRoot);
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "업로드 디렉터리를 생성할 수 없습니다.");
        }

        String datePrefix = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String storedName = datePrefix + "_" + UUID.randomUUID().toString().replace("-", "")
                + (ext.isEmpty() ? "" : "." + ext);

        Path targetPath = resolveSafePath(storedName);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "파일 저장 중 오류가 발생했습니다.");
        }

        String uploaderName = (user.getUserName() != null && !user.getUserName().isBlank())
                ? user.getUserName()
                : user.getUserId();

        return uploadedFileRepository.save(UploadedFile.builder()
                .targetType(targetType)
                .targetId(targetId)
                .originalName(originalName)
                .storedName(storedName)
                .contentType(contentType)
                .fileSize(file.getSize())
                .uploaderId(user.getUserId())
                .uploaderName(uploaderName)
                .build());
    }

    private Path resolveSafePath(String storedName) {
        Path resolved = uploadRoot.resolve(storedName).normalize();
        if (!resolved.startsWith(uploadRoot)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "잘못된 파일 경로입니다.");
        }
        return resolved;
    }

    private void deletePhysicalQuietly(String storedName) {
        try {
            Path path = resolveSafePath(storedName);
            Files.deleteIfExists(path);
        } catch (Exception e) {
            log.warn("물리 파일 삭제 실패 (storedName={}): {}", storedName, e.getMessage());
        }
    }

    private UploadedFileVO toVO(UploadedFile f) {
        boolean isImg = f.getContentType() != null && f.getContentType().toLowerCase(Locale.ROOT).startsWith("image/");
        String created = f.getCreatedAt() != null ? f.getCreatedAt().format(CREATED_FMT) : "";
        return new UploadedFileVO(
                f.getId(),
                f.getTargetType(),
                f.getTargetId(),
                f.getOriginalName(),
                f.getContentType(),
                f.getFileSize(),
                formatFileSize(f.getFileSize()),
                isImg,
                "/api/files/" + f.getId() + "/view",
                "/api/files/" + f.getId() + "/download",
                f.getUploaderId(),
                f.getUploaderName(),
                created
        );
    }

    private String formatFileSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        double kb = bytes / 1024.0;
        if (kb < 1024) return String.format(Locale.ROOT, "%.1f KB", kb);
        double mb = kb / 1024.0;
        return String.format(Locale.ROOT, "%.1f MB", mb);
    }

    private String sanitizeOriginalName(String raw) {
        if (raw == null || raw.isBlank()) return "file";
        String cleaned = raw.replace("\\", "/");
        int slash = cleaned.lastIndexOf('/');
        if (slash >= 0) cleaned = cleaned.substring(slash + 1);
        cleaned = cleaned.trim();
        if (cleaned.isEmpty()) return "file";
        return cleaned.length() > 220 ? cleaned.substring(cleaned.length() - 220) : cleaned;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) return "";
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private String resolveContentType(String rawContentType, String ext) {
        if (rawContentType != null && !rawContentType.isBlank()
                && !"application/octet-stream".equalsIgnoreCase(rawContentType)) {
            return rawContentType;
        }
        return switch (ext) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "gif" -> "image/gif";
            case "webp" -> "image/webp";
            case "pdf" -> "application/pdf";
            case "txt", "csv" -> "text/plain";
            default -> "application/octet-stream";
        };
    }

    private String normalizeTargetType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "targetType이 필요합니다.");
        }
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if (!Set.of(TARGET_NOTICE, TARGET_PROJECT, TARGET_PROFILE, TARGET_APPROVAL, TARGET_CHAT).contains(upper)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "지원하지 않는 첨부 대상입니다.");
        }
        return upper;
    }

    private int parseInt(String raw, String errMsg) {
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, errMsg);
        }
    }

    private long parseLong(String raw, String errMsg) {
        try {
            return Long.parseLong(raw.trim());
        } catch (NumberFormatException e) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, errMsg);
        }
    }

    private void requireApprovalAccess(long documentId, UserVO user) {
        if (isAdmin(user)) return;
        ApprovalDocument doc = approvalDocumentRepository.findById(documentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 결재 문서입니다."));
        if (user.getUserId().equals(doc.getDrafterId())) return;
        boolean isApprover = approvalLineRepository.existsByDocumentIdAndApproverId(documentId, user.getUserId());
        boolean isReferrer = approvalReferenceRepository.existsByDocumentIdAndReferrerId(documentId, user.getUserId());
        if (!isApprover && !isReferrer) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "해당 결재 문서에 접근 권한이 없습니다.");
        }
    }

    private void requireProjectAccess(int projectNumber, UserVO user) {
        if (isAdmin(user)) return;
        boolean member = projectMemberRepository.existsByProjectNumberAndUserId(projectNumber, user.getUserId());
        if (!member) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "해당 프로젝트에 접근 권한이 없습니다.");
        }
    }

    private void requireChatRoomAccess(long roomId, UserVO user) {
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "채팅방을 찾을 수 없습니다."));
        if (isAdmin(user)) return;
        if (chatRoomMemberRepository.existsByRoomIdAndUserId(room.getId(), user.getUserId())) {
            return;
        }
        if ("PUBLIC".equals(room.getRoomType())) {
            return;
        }
        if ("DEPARTMENT".equals(room.getRoomType())) {
            String dept = user.getDepartment() != null ? user.getDepartment().replace("/", "").trim() : "";
            if (!dept.isEmpty() && ("DEPT:" + dept).equals(room.getRoomKey())) {
                return;
            }
        }
        throw new BusinessException(ErrorCode.FORBIDDEN, "해당 채팅방의 이미지에 접근할 권한이 없습니다.");
    }

    private void requireLogin(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }

    private void requireAdmin(UserVO user) {
        requireLogin(user);
        if (!isAdmin(user)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "관리자만 사원 프로필 이미지를 변경할 수 있습니다.");
        }
    }

    private boolean isAdmin(UserVO user) {
        return user != null && ("admin".equalsIgnoreCase(user.getUserId()) || "관리자".equals(user.getPosition()));
    }

    public record LoadedFile(UploadedFile meta, Resource resource) {
    }
}
