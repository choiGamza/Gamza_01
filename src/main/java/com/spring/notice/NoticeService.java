package com.spring.notice;

import com.spring.domain.entity.Notice;
import com.spring.domain.entity.NoticeReply;
import com.spring.domain.repository.NoticeReplyRepository;
import com.spring.domain.repository.NoticeRepository;
import com.spring.file.service.FileStorageService;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.notice.dto.NoticeSaveRequest;
import com.spring.notification.service.NotificationService;
import com.spring.vo.NoticeReplyVO;
import com.spring.vo.NoticeVO;
import com.spring.vo.UserVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class NoticeService {

    private static final int DEFAULT_PAGE_SIZE = 10;
    private static final int MAX_PAGE_SIZE = 50;

    private final NoticeRepository noticeRepository;
    private final NoticeReplyRepository noticeReplyRepository;
    private final NotificationService notificationService;
    private final FileStorageService fileStorageService;

    public NoticeService(NoticeRepository noticeRepository,
                         NoticeReplyRepository noticeReplyRepository) {
        this(noticeRepository, noticeReplyRepository, null, null);
    }

    @Autowired
    public NoticeService(NoticeRepository noticeRepository,
                         NoticeReplyRepository noticeReplyRepository,
                         NotificationService notificationService,
                         FileStorageService fileStorageService) {
        this.noticeRepository = noticeRepository;
        this.noticeReplyRepository = noticeReplyRepository;
        this.notificationService = notificationService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> notice() {
        return getNoticeList(null, null, 1, DEFAULT_PAGE_SIZE);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getNoticeList(String searchType, String keyword, int page, int size) {
        int safePage = Math.max(page, 1);
        int safeSize = (size <= 0) ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
        String safeType = "name".equals(searchType) ? "name" : "title";
        String safeKeyword = keyword != null ? keyword.trim() : "";

        Pageable pageable = PageRequest.of(safePage - 1, safeSize);
        Page<Notice> noticePage;
        if (safeKeyword.isEmpty()) {
            noticePage = noticeRepository.findAllByOrderByImportantDescBidDesc(pageable);
        } else if ("name".equals(safeType)) {
            noticePage = noticeRepository.findByNameContainingIgnoreCaseOrderByImportantDescBidDesc(safeKeyword, pageable);
        } else {
            noticePage = noticeRepository.findByTitleContainingIgnoreCaseOrderByImportantDescBidDesc(safeKeyword, pageable);
        }

        List<NoticeVO> list = noticePage.getContent().stream().map(Notice::toVO).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("data", list);
        result.put("totalCount", noticePage.getTotalElements());
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("totalPages", Math.max(noticePage.getTotalPages(), 1));
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRecentForHome() {
        Pageable topThree = PageRequest.of(0, 3);
        List<NoticeVO> notices = noticeRepository.findByImportantOrderByBidDesc("true", topThree)
                .stream().map(Notice::toVO).toList();
        List<NoticeVO> boards = noticeRepository.findByImportantOrderByBidDesc("false", topThree)
                .stream().map(Notice::toVO).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("notices", notices);
        result.put("boards", boards);
        return result;
    }

    @Transactional
    public Map<String, Object> getNoticeDetail(int bid) {
        Notice notice = noticeRepository.findById(bid)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 게시글입니다."));
        notice.incrementHit();

        List<NoticeReplyVO> replies = noticeReplyRepository.findByBidOrderBySeqAsc(bid)
                .stream().map(NoticeReply::toVO).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("notice", notice.toVO());
        result.put("replies", replies);
        return result;
    }

    @Transactional
    public NoticeVO createNotice(NoticeSaveRequest req, UserVO loginUser) {
        validateTitleAndContent(req);
        String author = resolveAuthor(loginUser);
        String important = (isAdmin(loginUser) && "true".equalsIgnoreCase(req.important())) ? "true" : "false";

        Notice saved = noticeRepository.save(Notice.builder()
                .name(author)
                .title(req.title().trim())
                .content(req.content().trim())
                .important(important)
                .build());

        if (notificationService != null && "true".equals(important)) {
            notificationService.notifyAllActiveMembers(
                    author,
                    NotificationService.TYPE_NOTICE,
                    "새 중요 공지사항",
                    "[" + saved.getTitle() + "] 중요 공지가 등록되었습니다.",
                    "/notice"
            );
        }

        return saved.toVO();
    }

    @Transactional
    public void updateNotice(int bid, NoticeSaveRequest req, UserVO loginUser) {
        validateTitleAndContent(req);
        Notice existing = noticeRepository.findById(bid)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 게시글입니다."));
        verifyOwnerOrAdmin(existing.getName(), loginUser);
        existing.update(req.title().trim(), req.content().trim());
    }

    @Transactional
    public void deleteNotice(int bid, UserVO loginUser) {
        Notice existing = noticeRepository.findById(bid)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 게시글입니다."));
        verifyOwnerOrAdmin(existing.getName(), loginUser);

        noticeReplyRepository.deleteByBid(bid);
        if (fileStorageService != null) {
            fileStorageService.deleteAllByTarget(FileStorageService.TARGET_NOTICE, String.valueOf(bid));
        }
        noticeRepository.delete(existing);
    }

    @Transactional
    public NoticeReplyVO addReply(int bid, String replyContent, UserVO loginUser) {
        if (replyContent == null || replyContent.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "댓글 내용을 입력해 주세요.");
        }
        Notice targetNotice = noticeRepository.findById(bid)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 게시글입니다."));

        String replyAuthor = resolveAuthor(loginUser);
        NoticeReply saved = noticeReplyRepository.save(NoticeReply.builder()
                .bid(bid)
                .replyid(replyAuthor)
                .replycontent(replyContent.trim())
                .build());

        if (notificationService != null
                && targetNotice.getName() != null
                && !targetNotice.getName().equals(replyAuthor)) {
            String displayName = (loginUser != null && loginUser.getUserName() != null && !loginUser.getUserName().isBlank())
                    ? loginUser.getUserName()
                    : replyAuthor;
            notificationService.notifyUser(
                    targetNotice.getName(),
                    NotificationService.TYPE_REPLY,
                    "내 게시글에 새 댓글",
                    displayName + "님이 '" + targetNotice.getTitle() + "' 글에 댓글을 남겼습니다.",
                    "/notice"
            );
        }

        return saved.toVO();
    }

    @Transactional
    public void deleteReply(int bid, String replyId, String replyContent, UserVO loginUser) {
        if (replyContent == null || replyContent.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "삭제할 댓글 정보가 올바르지 않습니다.");
        }
        String targetAuthor = (replyId != null && !replyId.isBlank())
                ? replyId.trim()
                : resolveAuthor(loginUser);
        verifyOwnerOrAdmin(targetAuthor, loginUser);
        noticeReplyRepository.deleteByBidAndReplyidAndReplycontent(bid, targetAuthor, replyContent);
    }

    private void validateTitleAndContent(NoticeSaveRequest req) {
        if (req == null || req.title() == null || req.title().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "제목을 입력해 주세요.");
        }
        if (req.content() == null || req.content().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "내용을 입력해 주세요.");
        }
    }

    private void verifyOwnerOrAdmin(String ownerId, UserVO loginUser) {
        if (isAdmin(loginUser)) {
            return;
        }
        String currentId = loginUser != null ? loginUser.getUserId() : null;
        String currentName = loginUser != null ? loginUser.getUserName() : null;
        boolean isOwner = ownerId != null && (ownerId.equals(currentId) || ownerId.equals(currentName));
        if (!isOwner) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "작성자 또는 관리자만 수정/삭제할 수 있습니다.");
        }
    }

    private String resolveAuthor(UserVO loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return (loginUser.getUserId() != null && !loginUser.getUserId().isBlank())
                ? loginUser.getUserId()
                : loginUser.getUserName();
    }

    private boolean isAdmin(UserVO loginUser) {
        return loginUser != null && "admin".equalsIgnoreCase(loginUser.getUserId());
    }
}
