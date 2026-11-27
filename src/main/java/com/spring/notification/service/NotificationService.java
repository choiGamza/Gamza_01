package com.spring.notification.service;

import com.spring.domain.entity.Member;
import com.spring.domain.entity.Notification;
import com.spring.domain.repository.MemberRepository;
import com.spring.domain.repository.NotificationRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.notification.dto.NotificationListResponse;
import com.spring.notification.dto.NotificationVO;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    public static final String TYPE_NOTICE = "NOTICE";
    public static final String TYPE_REPLY = "REPLY";
    public static final String TYPE_HOLIDAY = "HOLIDAY";
    public static final String TYPE_PROJECT = "PROJECT";
    public static final String TYPE_CALENDAR = "CALENDAR";
    public static final String TYPE_APPROVAL = "APPROVAL";
    public static final String TYPE_SYSTEM = "SYSTEM";

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("MM.dd HH:mm");

    private final NotificationRepository notificationRepository;
    private final MemberRepository memberRepository;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 단일 사용자에게 알림을 DB에 저장하고 STOMP로 즉시 푸시합니다.
     */
    @Transactional
    public NotificationVO notifyUser(String recipientId, String type, String title, String message, String link) {
        if (recipientId == null || recipientId.isBlank()) {
            return null;
        }
        Notification saved = notificationRepository.save(Notification.builder()
                .recipientId(recipientId.trim())
                .type(type)
                .title(truncate(title, 120))
                .message(truncate(message, 400))
                .link(link)
                .isRead(false)
                .build());

        NotificationVO vo = toVO(saved);
        messagingTemplate.convertAndSend("/topic/user/" + saved.getRecipientId() + "/notifications", vo);
        return vo;
    }

    /**
     * 지정된 사용자 목록(발신자 제외)에게 알림을 일괄 발송합니다.
     */
    @Transactional
    public void notifyUsers(Collection<String> recipientIds, String excludeUserId,
                            String type, String title, String message, String link) {
        if (recipientIds == null || recipientIds.isEmpty()) {
            return;
        }
        LinkedHashSet<String> targets = new LinkedHashSet<>();
        for (String id : recipientIds) {
            if (id != null && !id.isBlank() && !id.equals(excludeUserId)) {
                targets.add(id.trim());
            }
        }
        for (String targetId : targets) {
            notifyUser(targetId, type, title, message, link);
        }
    }

    /**
     * 모든 활성 직원(발신자 제외)에게 공지 등 알림을 발송합니다.
     */
    @Transactional
    public void notifyAllActiveMembers(String excludeUserId, String type, String title, String message, String link) {
        List<String> allIds = memberRepository.findAllByDeleteFlagOrderBySeqAsc(0)
                .stream()
                .map(Member::getUserId)
                .toList();
        notifyUsers(allIds, excludeUserId, type, title, message, link);
    }

    /**
     * 특정 부서의 활성 직원(발신자 제외)에게 알림을 발송합니다.
     */
    @Transactional
    public void notifyDepartmentMembers(String department, String excludeUserId,
                                        String type, String title, String message, String link) {
        if (department == null || department.isBlank()) {
            return;
        }
        List<String> deptIds = memberRepository.findAllByDepartmentAndDeleteFlagOrderBySeqAsc(department.trim(), 0)
                .stream()
                .map(Member::getUserId)
                .toList();
        notifyUsers(deptIds, excludeUserId, type, title, message, link);
    }

    /**
     * 관리자(admin 또는 직급 '관리자')에게 알림을 발송합니다.
     */
    @Transactional
    public void notifyAdmins(String excludeUserId, String type, String title, String message, String link) {
        List<String> adminIds = memberRepository.findAllByDeleteFlagOrderBySeqAsc(0)
                .stream()
                .filter(m -> "admin".equalsIgnoreCase(m.getUserId()) || "관리자".equals(m.getPosition()))
                .map(Member::getUserId)
                .toList();
        notifyUsers(adminIds, excludeUserId, type, title, message, link);
    }

    @Transactional(readOnly = true)
    public NotificationListResponse getMyNotifications(UserVO user) {
        requireUser(user);
        String userId = user.getUserId();
        long unreadCount = notificationRepository.countByRecipientIdAndIsReadFalse(userId);
        List<NotificationVO> items = notificationRepository.findTop40ByRecipientIdOrderByIdDesc(userId)
                .stream()
                .map(this::toVO)
                .toList();
        return new NotificationListResponse(unreadCount, items);
    }

    @Transactional
    public NotificationVO markAsRead(Long id, UserVO user) {
        requireUser(user);
        Notification entity = notificationRepository.findByIdAndRecipientId(id, user.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "알림을 찾을 수 없습니다."));
        if (!entity.isRead()) {
            entity.setRead(true);
            notificationRepository.save(entity);
        }
        return toVO(entity);
    }

    @Transactional
    public void markAllAsRead(UserVO user) {
        requireUser(user);
        List<Notification> unread = notificationRepository.findByRecipientIdAndIsReadFalse(user.getUserId());
        if (!unread.isEmpty()) {
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        }
    }

    @Transactional
    public void deleteNotification(Long id, UserVO user) {
        requireUser(user);
        Notification entity = notificationRepository.findByIdAndRecipientId(id, user.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "알림을 찾을 수 없습니다."));
        notificationRepository.delete(entity);
    }

    @Transactional
    public void clearAll(UserVO user) {
        requireUser(user);
        notificationRepository.deleteByRecipientId(user.getUserId());
    }

    private NotificationVO toVO(Notification n) {
        LocalDateTime createdAt = n.getCreatedAt() != null ? n.getCreatedAt() : LocalDateTime.now();
        return new NotificationVO(
                n.getId(),
                n.getRecipientId(),
                n.getType(),
                n.getTitle(),
                n.getMessage(),
                n.getLink(),
                n.isRead(),
                createdAt.toString(),
                formatRelativeTime(createdAt)
        );
    }

    private String formatRelativeTime(LocalDateTime createdAt) {
        long minutes = Duration.between(createdAt, LocalDateTime.now()).toMinutes();
        if (minutes < 1) return "방금 전";
        if (minutes < 60) return minutes + "분 전";
        long hours = minutes / 60;
        if (hours < 24) return hours + "시간 전";
        long days = hours / 24;
        if (days < 7) return days + "일 전";
        return createdAt.format(DATE_FORMATTER);
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return "";
        String trimmed = value.trim();
        return trimmed.length() <= maxLen ? trimmed : trimmed.substring(0, maxLen - 1) + "…";
    }

    private void requireUser(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }
}
