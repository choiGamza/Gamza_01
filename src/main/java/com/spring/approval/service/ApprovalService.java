package com.spring.approval.service;

import com.spring.approval.dto.ApprovalActionRequest;
import com.spring.approval.dto.ApprovalCreateRequest;
import com.spring.approval.dto.ApprovalDocumentVO;
import com.spring.approval.dto.ApprovalLineVO;
import com.spring.approval.dto.ApprovalListResponse;
import com.spring.approval.dto.ApprovalReferenceVO;
import com.spring.domain.entity.ApprovalDocument;
import com.spring.domain.entity.ApprovalLine;
import com.spring.domain.entity.ApprovalReference;
import com.spring.domain.entity.Member;
import com.spring.domain.repository.ApprovalDocumentRepository;
import com.spring.domain.repository.ApprovalLineRepository;
import com.spring.domain.repository.ApprovalReferenceRepository;
import com.spring.domain.repository.MemberRepository;
import com.spring.file.service.FileStorageService;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.notification.service.NotificationService;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ApprovalService {

    private static final Set<String> VALID_DOC_TYPES = Set.of("EXPENSE", "PROPOSAL", "TRIP", "GENERAL");
    private static final Set<String> ACTIVE_STATUSES = Set.of("PENDING", "IN_PROGRESS");
    private static final Set<String> COMPLETED_STATUSES = Set.of("APPROVED", "REJECTED", "CANCELED");
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ApprovalDocumentRepository documentRepository;
    private final ApprovalLineRepository lineRepository;
    private final ApprovalReferenceRepository referenceRepository;
    private final MemberRepository memberRepository;
    private final NotificationService notificationService;
    private final FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public ApprovalListResponse listDocuments(String box, String docType, String keyword, UserVO user) {
        requireLogin(user);
        boolean admin = isAdmin(user);
        String myId = user.getUserId();

        List<ApprovalDocument> allDocs = documentRepository.findAllByOrderByIdDesc();
        if (allDocs.isEmpty()) {
            return new ApprovalListResponse(List.of(), new ApprovalListResponse.BoxCounts(0, 0, 0, 0, 0));
        }

        List<Long> docIds = allDocs.stream().map(ApprovalDocument::getId).toList();
        Map<Long, List<ApprovalLine>> linesByDoc = lineRepository
                .findByDocumentIdInOrderByDocumentIdAscStepOrderAsc(docIds)
                .stream()
                .collect(Collectors.groupingBy(ApprovalLine::getDocumentId));
        Map<Long, List<ApprovalReference>> refsByDoc = referenceRepository
                .findByDocumentIdInOrderByDocumentIdAscIdAsc(docIds)
                .stream()
                .collect(Collectors.groupingBy(ApprovalReference::getDocumentId));

        List<ApprovalDocumentVO> visible = new ArrayList<>();
        for (ApprovalDocument doc : allDocs) {
            List<ApprovalLine> lines = linesByDoc.getOrDefault(doc.getId(), List.of());
            List<ApprovalReference> refs = refsByDoc.getOrDefault(doc.getId(), List.of());
            boolean involved = admin
                    || myId.equals(doc.getDrafterId())
                    || lines.stream().anyMatch(l -> myId.equals(l.getApproverId()))
                    || refs.stream().anyMatch(r -> myId.equals(r.getReferrerId()));
            if (involved) {
                visible.add(toVO(doc, lines, refs, user));
            }
        }

        int inboxCount = (int) visible.stream().filter(ApprovalDocumentVO::canAct).count();
        int sentCount = (int) visible.stream().filter(d -> myId.equals(d.drafterId())).count();
        int referencedCount = (int) visible.stream()
                .filter(d -> d.referrers().stream().anyMatch(r -> myId.equals(r.referrerId())))
                .count();
        int completedCount = (int) visible.stream().filter(d -> COMPLETED_STATUSES.contains(d.status())).count();
        int allCount = visible.size();

        String safeBox = (box == null || box.isBlank()) ? "all" : box.trim().toLowerCase(Locale.ROOT);
        String typeFilter = (docType == null || docType.isBlank()) ? "" : docType.trim().toUpperCase(Locale.ROOT);
        String kw = (keyword == null || keyword.isBlank()) ? "" : keyword.trim().toLowerCase(Locale.ROOT);

        List<ApprovalDocumentVO> filtered = visible.stream()
                .filter(d -> switch (safeBox) {
                    case "inbox" -> d.canAct();
                    case "sent" -> myId.equals(d.drafterId());
                    case "referenced" -> d.referrers().stream().anyMatch(r -> myId.equals(r.referrerId()));
                    case "completed" -> COMPLETED_STATUSES.contains(d.status());
                    default -> true;
                })
                .filter(d -> typeFilter.isEmpty() || typeFilter.equals(d.docType()))
                .filter(d -> kw.isEmpty()
                        || d.title().toLowerCase(Locale.ROOT).contains(kw)
                        || d.docNo().toLowerCase(Locale.ROOT).contains(kw)
                        || d.drafterName().toLowerCase(Locale.ROOT).contains(kw))
                .toList();

        return new ApprovalListResponse(
                filtered,
                new ApprovalListResponse.BoxCounts(inboxCount, sentCount, referencedCount, completedCount, allCount)
        );
    }

    @Transactional(readOnly = true)
    public ApprovalDocumentVO getDocument(Long id, UserVO user) {
        requireLogin(user);
        ApprovalDocument doc = findDocOrThrow(id);
        List<ApprovalLine> lines = lineRepository.findByDocumentIdOrderByStepOrderAsc(id);
        List<ApprovalReference> refs = referenceRepository.findByDocumentIdOrderByIdAsc(id);
        requireReadAccess(doc, lines, refs, user);
        return toVO(doc, lines, refs, user);
    }

    @Transactional
    public ApprovalDocumentVO createDocument(ApprovalCreateRequest req, UserVO user) {
        requireLogin(user);
        if (req == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "결재 요청 정보가 필요합니다.");
        }

        String docType = normalizeDocType(req.docType());
        String title = req.title() != null ? req.title().trim() : "";
        String content = req.content() != null ? req.content().trim() : "";
        if (title.isEmpty() || content.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "제목과 내용을 모두 입력해 주세요.");
        }
        if (req.amount() != null && req.amount() < 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "금액은 0원 이상으로 입력해 주세요.");
        }

        // 1. 결재선 중복 제거 및 유효성 검증
        LinkedHashSet<String> uniqueApprovers = new LinkedHashSet<>();
        if (req.approverIds() != null) {
            for (String id : req.approverIds()) {
                if (id != null && !id.isBlank()) {
                    uniqueApprovers.add(id.trim());
                }
            }
        }
        if (uniqueApprovers.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "결재자를 최소 1명 이상 지정해 주세요.");
        }
        if (uniqueApprovers.size() > 5) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "결재선은 최대 5단계까지 지정할 수 있습니다.");
        }
        if (uniqueApprovers.contains(user.getUserId())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "기안자 본인은 결재선에 포함할 수 없습니다.");
        }

        List<Member> approverMembers = new ArrayList<>();
        for (String approverId : uniqueApprovers) {
            Member m = memberRepository.findByUserIdAndDeleteFlag(approverId, 0)
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 결재자입니다: " + approverId));
            approverMembers.add(m);
        }

        // 2. 참조인(선택) 중복 제거 및 유효성 검증 (본인 및 결재선 중복 자동 제외)
        LinkedHashSet<String> uniqueReferrers = new LinkedHashSet<>();
        if (req.referrerIds() != null) {
            for (String id : req.referrerIds()) {
                if (id != null && !id.isBlank()) {
                    String trimmed = id.trim();
                    if (!trimmed.equals(user.getUserId()) && !uniqueApprovers.contains(trimmed)) {
                        uniqueReferrers.add(trimmed);
                    }
                }
            }
        }
        if (uniqueReferrers.size() > 10) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "참조인은 최대 10명까지 지정할 수 있습니다.");
        }

        List<Member> referrerMembers = new ArrayList<>();
        for (String referrerId : uniqueReferrers) {
            Member m = memberRepository.findByUserIdAndDeleteFlag(referrerId, 0)
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 참조인입니다: " + referrerId));
            referrerMembers.add(m);
        }

        String drafterName = !isBlank(user.getUserName()) ? user.getUserName() : user.getUserId();
        String tempDocNo = "TMP-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT);

        ApprovalDocument savedDoc = documentRepository.save(ApprovalDocument.builder()
                .docNo(tempDocNo)
                .docType(docType)
                .title(title)
                .content(content)
                .amount(req.amount())
                .startDate(blankToNull(req.startDate()))
                .endDate(blankToNull(req.endDate()))
                .drafterId(user.getUserId())
                .drafterName(drafterName)
                .drafterDept(user.getDepartment())
                .drafterPosition(user.getPosition())
                .status("PENDING")
                .currentStep(1)
                .totalSteps(approverMembers.size())
                .build());

        String finalDocNo = String.format("GAMZA-%d-%04d", LocalDate.now().getYear(), savedDoc.getId());
        savedDoc.setDocNo(finalDocNo);
        savedDoc = documentRepository.save(savedDoc);

        List<ApprovalLine> savedLines = new ArrayList<>();
        for (int i = 0; i < approverMembers.size(); i++) {
            Member m = approverMembers.get(i);
            savedLines.add(lineRepository.save(ApprovalLine.builder()
                    .documentId(savedDoc.getId())
                    .stepOrder(i + 1)
                    .approverId(m.getUserId())
                    .approverName(m.getUserName())
                    .approverDept(m.getDepartment())
                    .approverPosition(m.getPosition())
                    .status("WAITING")
                    .build()));
        }

        List<ApprovalReference> savedRefs = new ArrayList<>();
        for (Member m : referrerMembers) {
            savedRefs.add(referenceRepository.save(ApprovalReference.builder()
                    .documentId(savedDoc.getId())
                    .referrerId(m.getUserId())
                    .referrerName(m.getUserName())
                    .referrerDept(m.getDepartment())
                    .referrerPosition(m.getPosition())
                    .build()));
        }

        // 1차 결재자에게 실시간 알림 발송
        ApprovalLine firstApprover = savedLines.get(0);
        notificationService.notifyUser(
                firstApprover.getApproverId(),
                NotificationService.TYPE_APPROVAL,
                "새 결재 요청이 도착했습니다",
                String.format("[%s] %s (%s 기안)", docTypeLabel(docType), title, drafterName),
                "/approvals?doc=" + savedDoc.getId()
        );

        // 참조인들에게 참조 공유 알림 발송
        if (!savedRefs.isEmpty()) {
            List<String> refIds = savedRefs.stream().map(ApprovalReference::getReferrerId).toList();
            notificationService.notifyUsers(
                    refIds,
                    user.getUserId(),
                    NotificationService.TYPE_APPROVAL,
                    "전자결재 참조 문서가 공유되었습니다",
                    String.format("[%s] %s (%s 기안 · 참조)", docTypeLabel(docType), title, drafterName),
                    "/approvals?doc=" + savedDoc.getId()
            );
        }

        return toVO(savedDoc, savedLines, savedRefs, user);
    }

    @Transactional
    public ApprovalDocumentVO approve(Long documentId, ApprovalActionRequest req, UserVO user) {
        requireLogin(user);
        ApprovalDocument doc = findDocOrThrow(documentId);
        if (!ACTIVE_STATUSES.contains(doc.getStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 결재가 종료된 문서입니다.");
        }

        List<ApprovalLine> lines = lineRepository.findByDocumentIdOrderByStepOrderAsc(documentId);
        List<ApprovalReference> refs = referenceRepository.findByDocumentIdOrderByIdAsc(documentId);
        ApprovalLine currentLine = lines.stream()
                .filter(l -> l.getStepOrder() == doc.getCurrentStep())
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "결재선 정보를 찾을 수 없습니다."));

        if (!user.getUserId().equals(currentLine.getApproverId()) || !"WAITING".equals(currentLine.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "현재 결재 차례인 결재자만 승인할 수 있습니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        String comment = req != null && req.comment() != null ? req.comment().trim() : "";
        currentLine.setStatus("APPROVED");
        currentLine.setComment(comment.isEmpty() ? "승인합니다." : comment);
        currentLine.setActedAt(now);
        lineRepository.save(currentLine);

        if (doc.getCurrentStep() < doc.getTotalSteps()) {
            int nextStep = doc.getCurrentStep() + 1;
            doc.setCurrentStep(nextStep);
            doc.setStatus("IN_PROGRESS");
            documentRepository.save(doc);

            lines.stream()
                    .filter(l -> l.getStepOrder() == nextStep)
                    .findFirst()
                    .ifPresent(nextLine -> notificationService.notifyUser(
                            nextLine.getApproverId(),
                            NotificationService.TYPE_APPROVAL,
                            "결재 차례가 되었습니다 (" + nextStep + "차)",
                            String.format("[%s] %s (%s 기안)", docTypeLabel(doc.getDocType()), doc.getTitle(), doc.getDrafterName()),
                            "/approvals?doc=" + doc.getId()
                    ));

            notificationService.notifyUser(
                    doc.getDrafterId(),
                    NotificationService.TYPE_APPROVAL,
                    currentLine.getStepOrder() + "차 결재가 승인되었습니다",
                    String.format("'%s' — %s %s 승인", doc.getTitle(), currentLine.getApproverName(), safeText(currentLine.getApproverPosition())),
                    "/approvals?doc=" + doc.getId()
            );
        } else {
            doc.setStatus("APPROVED");
            doc.setCompletedAt(now);
            documentRepository.save(doc);

            notificationService.notifyUser(
                    doc.getDrafterId(),
                    NotificationService.TYPE_APPROVAL,
                    "전자결재가 최종 승인되었습니다",
                    String.format("[%s] %s (문서번호 %s)", docTypeLabel(doc.getDocType()), doc.getTitle(), doc.getDocNo()),
                    "/approvals?doc=" + doc.getId()
            );

            if (!refs.isEmpty()) {
                List<String> refIds = refs.stream().map(ApprovalReference::getReferrerId).toList();
                notificationService.notifyUsers(
                        refIds,
                        user.getUserId(),
                        NotificationService.TYPE_APPROVAL,
                        "참조 중인 결재가 최종 승인되었습니다",
                        String.format("[%s] %s (문서번호 %s)", docTypeLabel(doc.getDocType()), doc.getTitle(), doc.getDocNo()),
                        "/approvals?doc=" + doc.getId()
                );
            }
        }

        return toVO(doc, lines, refs, user);
    }

    @Transactional
    public ApprovalDocumentVO reject(Long documentId, ApprovalActionRequest req, UserVO user) {
        requireLogin(user);
        String reason = req != null && req.comment() != null ? req.comment().trim() : "";
        if (reason.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "반려 시에는 반려 사유를 반드시 입력해 주세요.");
        }

        ApprovalDocument doc = findDocOrThrow(documentId);
        if (!ACTIVE_STATUSES.contains(doc.getStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 결재가 종료된 문서입니다.");
        }

        List<ApprovalLine> lines = lineRepository.findByDocumentIdOrderByStepOrderAsc(documentId);
        List<ApprovalReference> refs = referenceRepository.findByDocumentIdOrderByIdAsc(documentId);
        ApprovalLine currentLine = lines.stream()
                .filter(l -> l.getStepOrder() == doc.getCurrentStep())
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "결재선 정보를 찾을 수 없습니다."));

        if (!user.getUserId().equals(currentLine.getApproverId()) || !"WAITING".equals(currentLine.getStatus())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "현재 결재 차례인 결재자만 반려할 수 있습니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        currentLine.setStatus("REJECTED");
        currentLine.setComment(reason);
        currentLine.setActedAt(now);
        lineRepository.save(currentLine);

        doc.setStatus("REJECTED");
        doc.setCompletedAt(now);
        documentRepository.save(doc);

        notificationService.notifyUser(
                doc.getDrafterId(),
                NotificationService.TYPE_APPROVAL,
                "전자결재가 반려되었습니다",
                String.format("'%s' — %s 반려 사유: %s", doc.getTitle(), currentLine.getApproverName(), reason),
                "/approvals?doc=" + doc.getId()
        );

        return toVO(doc, lines, refs, user);
    }

    @Transactional
    public ApprovalDocumentVO cancel(Long documentId, UserVO user) {
        requireLogin(user);
        ApprovalDocument doc = findDocOrThrow(documentId);
        if (!user.getUserId().equals(doc.getDrafterId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "기안자 본인만 상신을 회수할 수 있습니다.");
        }
        if (!"PENDING".equals(doc.getStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "결재가 이미 진행되었거나 종료된 문서는 회수할 수 없습니다.");
        }

        doc.setStatus("CANCELED");
        doc.setCompletedAt(LocalDateTime.now());
        documentRepository.save(doc);

        List<ApprovalLine> lines = lineRepository.findByDocumentIdOrderByStepOrderAsc(documentId);
        List<ApprovalReference> refs = referenceRepository.findByDocumentIdOrderByIdAsc(documentId);
        return toVO(doc, lines, refs, user);
    }

    @Transactional
    public void deleteDocument(Long documentId, UserVO user) {
        requireLogin(user);
        ApprovalDocument doc = findDocOrThrow(documentId);
        boolean admin = isAdmin(user);
        boolean isDrafterDeletable = user.getUserId().equals(doc.getDrafterId())
                && ("CANCELED".equals(doc.getStatus()) || "REJECTED".equals(doc.getStatus()));

        if (!admin && !isDrafterDeletable) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "회수·반려된 본인 문서 또는 관리자만 삭제할 수 있습니다.");
        }

        fileStorageService.deleteAllByTarget(FileStorageService.TARGET_APPROVAL, String.valueOf(documentId));
        referenceRepository.deleteByDocumentId(documentId);
        lineRepository.deleteByDocumentId(documentId);
        documentRepository.delete(doc);
    }

    private ApprovalDocumentVO toVO(ApprovalDocument doc, List<ApprovalLine> lines,
                                    List<ApprovalReference> refs, UserVO user) {
        String myId = user.getUserId();
        boolean admin = isAdmin(user);
        boolean active = ACTIVE_STATUSES.contains(doc.getStatus());

        ApprovalLine currentLine = active
                ? lines.stream().filter(l -> l.getStepOrder() == doc.getCurrentStep()).findFirst().orElse(null)
                : null;

        boolean canAct = currentLine != null
                && myId.equals(currentLine.getApproverId())
                && "WAITING".equals(currentLine.getStatus());
        boolean canCancel = myId.equals(doc.getDrafterId()) && "PENDING".equals(doc.getStatus());
        boolean canDelete = admin || (myId.equals(doc.getDrafterId())
                && ("CANCELED".equals(doc.getStatus()) || "REJECTED".equals(doc.getStatus())));

        List<ApprovalLineVO> lineVos = lines.stream()
                .map(l -> new ApprovalLineVO(
                        l.getId(),
                        l.getStepOrder(),
                        l.getApproverId(),
                        l.getApproverName(),
                        l.getApproverDept(),
                        l.getApproverPosition(),
                        l.getStatus(),
                        l.getComment(),
                        l.getActedAt() != null ? l.getActedAt().format(DT_FMT) : null
                ))
                .toList();

        List<ApprovalReferenceVO> refVos = refs.stream()
                .map(r -> new ApprovalReferenceVO(
                        r.getId(),
                        r.getReferrerId(),
                        r.getReferrerName(),
                        r.getReferrerDept(),
                        r.getReferrerPosition()
                ))
                .toList();

        return new ApprovalDocumentVO(
                doc.getId(),
                doc.getDocNo(),
                doc.getDocType(),
                docTypeLabel(doc.getDocType()),
                doc.getTitle(),
                doc.getContent(),
                doc.getAmount(),
                doc.getStartDate(),
                doc.getEndDate(),
                doc.getDrafterId(),
                doc.getDrafterName(),
                doc.getDrafterDept(),
                doc.getDrafterPosition(),
                doc.getStatus(),
                statusLabel(doc.getStatus()),
                doc.getCurrentStep(),
                doc.getTotalSteps(),
                currentLine != null ? currentLine.getApproverName() : null,
                doc.getCreatedAt() != null ? doc.getCreatedAt().format(DT_FMT) : "",
                doc.getCompletedAt() != null ? doc.getCompletedAt().format(DT_FMT) : null,
                canAct,
                canCancel,
                canDelete,
                lineVos,
                refVos
        );
    }

    private ApprovalDocument findDocOrThrow(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "결재 문서를 찾을 수 없습니다."));
    }

    private void requireReadAccess(ApprovalDocument doc, List<ApprovalLine> lines,
                                   List<ApprovalReference> refs, UserVO user) {
        if (isAdmin(user)) return;
        String myId = user.getUserId();
        boolean allowed = myId.equals(doc.getDrafterId())
                || lines.stream().anyMatch(l -> myId.equals(l.getApproverId()))
                || refs.stream().anyMatch(r -> myId.equals(r.getReferrerId()));
        if (!allowed) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "해당 결재 문서를 열람할 권한이 없습니다.");
        }
    }

    private String normalizeDocType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "문서 유형을 선택해 주세요.");
        }
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_DOC_TYPES.contains(upper)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "지원하지 않는 문서 유형입니다.");
        }
        return upper;
    }

    public static String docTypeLabel(String docType) {
        if (docType == null) return "일반기안";
        return switch (docType) {
            case "EXPENSE" -> "지출결의서";
            case "PROPOSAL" -> "업무품의서";
            case "TRIP" -> "외근·출장신청서";
            default -> "일반기안";
        };
    }

    public static String statusLabel(String status) {
        if (status == null) return "대기";
        return switch (status) {
            case "PENDING" -> "결재 대기";
            case "IN_PROGRESS" -> "결재 진행 중";
            case "APPROVED" -> "최종 승인";
            case "REJECTED" -> "반려";
            case "CANCELED" -> "기안 회수";
            default -> status;
        };
    }

    private String blankToNull(String raw) {
        return (raw == null || raw.isBlank()) ? null : raw.trim();
    }

    private String safeText(String raw) {
        return raw == null ? "" : raw;
    }

    private boolean isBlank(String raw) {
        return raw == null || raw.isBlank();
    }

    private void requireLogin(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }

    private boolean isAdmin(UserVO user) {
        return user != null && ("admin".equalsIgnoreCase(user.getUserId()) || "관리자".equals(user.getPosition()));
    }
}
