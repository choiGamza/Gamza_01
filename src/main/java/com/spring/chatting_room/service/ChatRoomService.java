package com.spring.chatting_room.service;

import com.spring.chatting_room.dto.*;
import com.spring.domain.entity.ChatMessageEntity;
import com.spring.domain.entity.ChatRoom;
import com.spring.domain.entity.ChatRoomMember;
import com.spring.domain.entity.Member;
import com.spring.domain.repository.ChatMessageRepository;
import com.spring.domain.repository.ChatRoomMemberRepository;
import com.spring.domain.repository.ChatRoomRepository;
import com.spring.domain.repository.MemberRepository;
import com.spring.file.dto.UploadedFileVO;
import com.spring.file.service.FileStorageService;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatRoomService {

    public static final String ROOM_TYPE_PUBLIC = "PUBLIC";
    public static final String ROOM_TYPE_DEPARTMENT = "DEPARTMENT";
    public static final String ROOM_TYPE_DIRECT = "DIRECT";
    public static final String ROOM_TYPE_GROUP = "GROUP";

    public static final String MSG_TYPE_CHAT = "CHAT";
    public static final String MSG_TYPE_STICKER = "STICKER";
    public static final String MSG_TYPE_IMAGE = "IMAGE";
    public static final String MSG_TYPE_SYSTEM = "SYSTEM";

    public static final String PUBLIC_ROOM_KEY = "PUBLIC:ALL";

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("a hh:mm", Locale.KOREAN);

    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final MemberRepository memberRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final FileStorageService fileStorageService;

    /**
     * 로그인 사용자의 기본 채팅방(전사 라운지 + 본인 부서방) 존재 및 참여를 보장합니다.
     */
    @Transactional
    public void ensureDefaultRoomsForUser(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            return;
        }

        List<Member> activeMembers = memberRepository.findAllByDeleteFlagOrderBySeqAsc(0);

        // 1. 전사 라운지
        ChatRoom publicRoom = chatRoomRepository.findByRoomKey(PUBLIC_ROOM_KEY).orElseGet(() -> {
            ChatRoom created = chatRoomRepository.save(ChatRoom.builder()
                    .name("전사 라운지")
                    .roomType(ROOM_TYPE_PUBLIC)
                    .roomKey(PUBLIC_ROOM_KEY)
                    .creatorId("admin")
                    .build());
            for (Member member : activeMembers) {
                addMemberIfAbsent(created.getId(), member.getUserId());
            }
            return created;
        });
        addMemberIfAbsent(publicRoom.getId(), user.getUserId());

        // 2. 부서 채팅방
        String department = sanitizeDepartment(user.getDepartment());
        if (!department.isEmpty()) {
            String deptKey = "DEPT:" + department;
            ChatRoom deptRoom = chatRoomRepository.findByRoomKey(deptKey).orElseGet(() -> {
                ChatRoom created = chatRoomRepository.save(ChatRoom.builder()
                        .name(department + " 채팅방")
                        .roomType(ROOM_TYPE_DEPARTMENT)
                        .roomKey(deptKey)
                        .creatorId("admin")
                        .build());
                for (Member member : activeMembers) {
                    if (department.equals(sanitizeDepartment(member.getDepartment()))) {
                        addMemberIfAbsent(created.getId(), member.getUserId());
                    }
                }
                return created;
            });
            addMemberIfAbsent(deptRoom.getId(), user.getUserId());
        }
    }

    @Transactional
    public List<ChatRoomVO> getMyRooms(UserVO user) {
        requireUser(user);
        ensureDefaultRoomsForUser(user);

        List<ChatRoomMember> myMemberships = chatRoomMemberRepository.findByUserId(user.getUserId());
        if (myMemberships.isEmpty()) {
            return List.of();
        }

        List<Long> roomIds = myMemberships.stream()
                .map(ChatRoomMember::getRoomId)
                .distinct()
                .toList();

        List<ChatRoom> rooms = chatRoomRepository.findByIdIn(roomIds);
        Map<String, Member> memberMap = loadActiveMemberMap();

        List<ChatRoomVO> result = new ArrayList<>();
        for (ChatRoom room : rooms) {
            result.add(toRoomVO(room, user, memberMap));
        }

        result.sort((a, b) -> {
            String timeA = a.lastMessageIso() != null ? a.lastMessageIso() : "";
            String timeB = b.lastMessageIso() != null ? b.lastMessageIso() : "";
            int cmp = timeB.compareTo(timeA);
            if (cmp != 0) {
                return cmp;
            }
            int typeCmp = Integer.compare(roomTypeOrder(a.roomType()), roomTypeOrder(b.roomType()));
            if (typeCmp != 0) {
                return typeCmp;
            }
            return Long.compare(b.id(), a.id());
        });

        return result;
    }

    @Transactional
    public ChatRoomVO createRoom(ChatRoomCreateRequest req, UserVO user) {
        requireUser(user);

        LinkedHashSet<String> targetIds = new LinkedHashSet<>();
        if (req.memberIds() != null) {
            for (String rawId : req.memberIds()) {
                if (rawId != null && !rawId.isBlank() && !rawId.equals(user.getUserId())) {
                    targetIds.add(rawId.trim());
                }
            }
        }

        if (targetIds.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "대화할 다른 멤버를 1명 이상 선택해 주세요.");
        }

        Map<String, Member> memberMap = loadActiveMemberMap();
        List<Member> targetMembers = new ArrayList<>();
        for (String targetId : targetIds) {
            Member target = memberMap.get(targetId);
            if (target == null) {
                throw new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않거나 비활성화된 직원입니다: " + targetId);
            }
            targetMembers.add(target);
        }

        String requestedName = req.name() != null ? req.name().trim() : "";
        String creatorName = resolveDisplayName(user, memberMap);

        // 1명만 선택하고 방 이름이 비어있으면 1:1 DM (기존 DM이 있으면 재사용)
        if (targetMembers.size() == 1 && requestedName.isEmpty()) {
            Member partner = targetMembers.get(0);
            String dmKey = buildDirectRoomKey(user.getUserId(), partner.getUserId());

            Optional<ChatRoom> existingOpt = chatRoomRepository.findByRoomKey(dmKey);
            if (existingOpt.isPresent()) {
                ChatRoom existing = existingOpt.get();
                boolean reAdded = addMemberIfAbsent(existing.getId(), user.getUserId())
                        | addMemberIfAbsent(existing.getId(), partner.getUserId());
                if (reAdded) {
                    notifyUsersRoomEvent(List.of(user.getUserId(), partner.getUserId()), "ROOM_UPDATED", existing.getId(), null);
                }
                return toRoomVO(existing, user, memberMap);
            }

            ChatRoom room = chatRoomRepository.save(ChatRoom.builder()
                    .name(partner.getUserName())
                    .roomType(ROOM_TYPE_DIRECT)
                    .roomKey(dmKey)
                    .creatorId(user.getUserId())
                    .build());

            addMemberIfAbsent(room.getId(), user.getUserId());
            addMemberIfAbsent(room.getId(), partner.getUserId());

            saveAndBroadcastSystemMessage(
                    room.getId(),
                    creatorName + "님과 " + partner.getUserName() + "님의 1:1 대화가 시작되었습니다.");

            notifyUsersRoomEvent(List.of(user.getUserId(), partner.getUserId()), "ROOM_CREATED", room.getId(), null);
            return toRoomVO(room, user, memberMap);
        }

        // 그룹 채팅방 생성
        String roomName = requestedName.isEmpty()
                ? buildDefaultGroupName(creatorName, targetMembers)
                : requestedName;

        ChatRoom room = chatRoomRepository.save(ChatRoom.builder()
                .name(roomName)
                .roomType(ROOM_TYPE_GROUP)
                .roomKey(null)
                .creatorId(user.getUserId())
                .build());

        List<String> participantIds = new ArrayList<>();
        participantIds.add(user.getUserId());
        addMemberIfAbsent(room.getId(), user.getUserId());

        for (Member target : targetMembers) {
            participantIds.add(target.getUserId());
            addMemberIfAbsent(room.getId(), target.getUserId());
        }

        saveAndBroadcastSystemMessage(
                room.getId(),
                creatorName + "님이 '" + roomName + "' 채팅방을 개설했습니다.");

        notifyUsersRoomEvent(participantIds, "ROOM_CREATED", room.getId(), null);
        return toRoomVO(room, user, memberMap);
    }

    @Transactional
    public List<ChatRoomMessageVO> getMessages(Long roomId, UserVO user) {
        requireUser(user);
        ChatRoom room = findRoomOrThrow(roomId);
        ensureMembershipOrThrow(room, user);

        List<ChatMessageEntity> latest = chatMessageRepository.findTop100ByRoomIdOrderByIdDesc(roomId);
        List<ChatMessageEntity> ordered = new ArrayList<>(latest);
        Collections.reverse(ordered);
        return ordered.stream().map(this::toMessageVO).toList();
    }

    @Transactional
    public ChatRoomMessageVO sendMessage(Long roomId, String senderId, String senderName, String type, String content) {
        if (senderId == null || senderId.isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        String trimmedContent = content != null ? content.trim() : "";
        if (trimmedContent.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "메시지 내용을 입력해 주세요.");
        }
        if (trimmedContent.length() > 1000) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "메시지는 1000자 이내로 입력해 주세요.");
        }

        ChatRoom room = findRoomOrThrow(roomId);
        if (!chatRoomMemberRepository.existsByRoomIdAndUserId(room.getId(), senderId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "해당 채팅방의 참여 멤버만 메시지를 보낼 수 있습니다.");
        }

        String resolvedName = (senderName != null && !senderName.isBlank())
                ? senderName.trim()
                : memberRepository.findByUserIdAndDeleteFlag(senderId, 0)
                        .map(Member::getUserName)
                        .orElse(senderId);

        String normalizedType = MSG_TYPE_STICKER.equalsIgnoreCase(type) ? MSG_TYPE_STICKER : MSG_TYPE_CHAT;

        ChatMessageEntity saved = chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(room.getId())
                .senderId(senderId)
                .senderName(resolvedName)
                .messageType(normalizedType)
                .content(trimmedContent)
                .build());

        ChatRoomMessageVO messageVO = toMessageVO(saved);

        // 현재 방 구독자에게 실시간 메시지 전송
        messagingTemplate.convertAndSend("/topic/room/" + room.getId(), messageVO);

        // 방에 속한 모든 멤버의 개인 채널로 알림 전송 (목록 갱신 & 안 읽은 배지 카운트용)
        List<String> memberIds = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(room.getId())
                .stream()
                .map(ChatRoomMember::getUserId)
                .toList();
        notifyUsersRoomEvent(memberIds, "NEW_MESSAGE", room.getId(), messageVO);

        return messageVO;
    }

    /**
     * 채팅방에 이미지를 업로드하고 IMAGE 타입 메시지로 실시간 브로드캐스트합니다.
     */
    @Transactional
    public ChatRoomMessageVO sendImageMessage(Long roomId, MultipartFile file, String caption, UserVO user) {
        requireUser(user);
        ChatRoom room = findRoomOrThrow(roomId);
        ensureMembershipOrThrow(room, user);

        String trimmedCaption = caption != null ? caption.trim() : "";
        if (trimmedCaption.length() > 300) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "이미지 설명은 300자 이내로 입력해 주세요.");
        }

        UploadedFileVO uploaded = fileStorageService.uploadChatImage(room.getId(), file, user);
        String safeName = uploaded.originalName().replace("|", "_");
        String encodedContent = "IMAGE:" + uploaded.id() + "|" + uploaded.url() + "|" + safeName
                + (trimmedCaption.isEmpty() ? "" : "|" + trimmedCaption);
        if (encodedContent.length() > 1000) {
            encodedContent = encodedContent.substring(0, 1000);
        }

        String resolvedName = (user.getUserName() != null && !user.getUserName().isBlank())
                ? user.getUserName().trim()
                : memberRepository.findByUserIdAndDeleteFlag(user.getUserId(), 0)
                        .map(Member::getUserName)
                        .orElse(user.getUserId());

        ChatMessageEntity saved = chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(room.getId())
                .senderId(user.getUserId())
                .senderName(resolvedName)
                .messageType(MSG_TYPE_IMAGE)
                .content(encodedContent)
                .build());

        ChatRoomMessageVO messageVO = toMessageVO(saved);
        messagingTemplate.convertAndSend("/topic/room/" + room.getId(), messageVO);

        List<String> memberIds = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(room.getId())
                .stream()
                .map(ChatRoomMember::getUserId)
                .toList();
        notifyUsersRoomEvent(memberIds, "NEW_MESSAGE", room.getId(), messageVO);

        return messageVO;
    }

    @Transactional
    public ChatRoomVO inviteMembers(Long roomId, List<String> memberIds, UserVO user) {
        requireUser(user);
        ChatRoom room = findRoomOrThrow(roomId);
        ensureMembershipOrThrow(room, user);

        if (isDefaultRoom(room)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "전사 라운지와 부서 채팅방은 별도로 멤버를 초대할 수 없습니다.");
        }

        Map<String, Member> memberMap = loadActiveMemberMap();
        List<ChatRoomMember> existingMembers = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(roomId);
        Set<String> existingUserIds = existingMembers.stream()
                .map(ChatRoomMember::getUserId)
                .collect(Collectors.toSet());

        List<Member> newlyAdded = new ArrayList<>();
        if (memberIds != null) {
            LinkedHashSet<String> distinctIds = new LinkedHashSet<>();
            for (String rawId : memberIds) {
                if (rawId != null && !rawId.isBlank()) {
                    distinctIds.add(rawId.trim());
                }
            }
            for (String targetId : distinctIds) {
                if (existingUserIds.contains(targetId)) {
                    continue;
                }
                Member target = memberMap.get(targetId);
                if (target == null) {
                    throw new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않거나 비활성화된 직원입니다: " + targetId);
                }
                addMemberIfAbsent(roomId, targetId);
                newlyAdded.add(target);
            }
        }

        if (newlyAdded.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "초대할 새로운 멤버를 선택해 주세요.");
        }

        // 1:1 DM 방에 추가 인원을 초대하면 GROUP 방으로 승격
        if (ROOM_TYPE_DIRECT.equals(room.getRoomType())) {
            room.setRoomType(ROOM_TYPE_GROUP);
            room.setRoomKey(null);
            List<ChatRoomMember> allAfterInvite = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(roomId);
            List<String> names = allAfterInvite.stream()
                    .map(m -> {
                        Member mem = memberMap.get(m.getUserId());
                        return mem != null ? mem.getUserName() : m.getUserId();
                    })
                    .toList();
            room.setName(formatMemberNames(names));
            chatRoomRepository.save(room);
        }

        String inviterName = resolveDisplayName(user, memberMap);
        String invitedNames = newlyAdded.stream()
                .map(Member::getUserName)
                .collect(Collectors.joining(", "));

        saveAndBroadcastSystemMessage(
                roomId,
                inviterName + "님이 " + invitedNames + "님을 초대했습니다.");

        List<String> allMemberIds = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(roomId)
                .stream()
                .map(ChatRoomMember::getUserId)
                .toList();
        notifyUsersRoomEvent(allMemberIds, "ROOM_UPDATED", roomId, null);

        return toRoomVO(room, user, memberMap);
    }

    @Transactional
    public void leaveRoom(Long roomId, UserVO user) {
        requireUser(user);
        ChatRoom room = findRoomOrThrow(roomId);

        if (isDefaultRoom(room)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "전사 라운지와 부서 채팅방에서는 나갈 수 없습니다.");
        }

        if (!chatRoomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "참여 중인 채팅방이 아닙니다.");
        }

        chatRoomMemberRepository.deleteByRoomIdAndUserId(roomId, user.getUserId());

        List<ChatRoomMember> remaining = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(roomId);
        if (remaining.isEmpty()) {
            fileStorageService.deleteAllByTarget(FileStorageService.TARGET_CHAT, String.valueOf(roomId));
            chatMessageRepository.deleteByRoomId(roomId);
            chatRoomRepository.delete(room);
            notifyUsersRoomEvent(List.of(user.getUserId()), "ROOM_DELETED", roomId, null);
            return;
        }

        String leaverName = (user.getUserName() != null && !user.getUserName().isBlank())
                ? user.getUserName()
                : user.getUserId();
        saveAndBroadcastSystemMessage(roomId, leaverName + "님이 채팅방을 나갔습니다.");

        List<String> remainingIds = remaining.stream().map(ChatRoomMember::getUserId).toList();
        notifyUsersRoomEvent(remainingIds, "ROOM_UPDATED", roomId, null);
        notifyUsersRoomEvent(List.of(user.getUserId()), "ROOM_DELETED", roomId, null);
    }

    @Transactional
    public void deleteRoom(Long roomId, UserVO user) {
        requireUser(user);
        ChatRoom room = findRoomOrThrow(roomId);

        if (isDefaultRoom(room)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "전사 라운지와 부서 채팅방은 삭제할 수 없습니다.");
        }

        boolean canDelete = isAdmin(user) || Objects.equals(room.getCreatorId(), user.getUserId());
        if (!canDelete) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "채팅방 개설자 또는 관리자만 방을 삭제할 수 있습니다.");
        }

        Set<String> notifyTargets = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(roomId)
                .stream()
                .map(ChatRoomMember::getUserId)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        notifyTargets.add(user.getUserId());

        fileStorageService.deleteAllByTarget(FileStorageService.TARGET_CHAT, String.valueOf(roomId));
        chatMessageRepository.deleteByRoomId(roomId);
        chatRoomMemberRepository.deleteByRoomId(roomId);
        chatRoomRepository.delete(room);

        Map<String, Object> deletedEvent = Map.of(
                "event", "ROOM_DELETED",
                "roomId", roomId
        );
        messagingTemplate.convertAndSend("/topic/room/" + roomId, deletedEvent);
        notifyUsersRoomEvent(new ArrayList<>(notifyTargets), "ROOM_DELETED", roomId, null);
    }

    private ChatRoomVO toRoomVO(ChatRoom room, UserVO viewer, Map<String, Member> memberMap) {
        List<ChatRoomMember> roomMembers = chatRoomMemberRepository.findByRoomIdOrderByJoinedAtAsc(room.getId());
        List<ChatRoomMemberVO> memberVOs = new ArrayList<>();
        for (ChatRoomMember rm : roomMembers) {
            Member m = memberMap.get(rm.getUserId());
            if (m != null) {
                memberVOs.add(new ChatRoomMemberVO(
                        m.getUserId(),
                        m.getUserName(),
                        m.getDepartment(),
                        m.getPosition(),
                        m.getProfileimg()
                ));
            } else {
                memberVOs.add(new ChatRoomMemberVO(rm.getUserId(), rm.getUserId(), "", "", "false"));
            }
        }

        String displayName = room.getName();
        if (ROOM_TYPE_DIRECT.equals(room.getRoomType())) {
            displayName = memberVOs.stream()
                    .filter(m -> !Objects.equals(m.userId(), viewer.getUserId()))
                    .map(ChatRoomMemberVO::userName)
                    .findFirst()
                    .orElse(room.getName());
        }

        boolean canDelete = !isDefaultRoom(room)
                && (isAdmin(viewer) || Objects.equals(room.getCreatorId(), viewer.getUserId()));

        Optional<ChatMessageEntity> lastMsgOpt = chatMessageRepository.findTop1ByRoomIdOrderByIdDesc(room.getId());
        String lastMessage = lastMsgOpt.map(ChatMessageEntity::getContent).orElse(null);
        String lastMessageType = lastMsgOpt.map(ChatMessageEntity::getMessageType).orElse(null);
        LocalDateTime activityTime = lastMsgOpt.map(ChatMessageEntity::getCreatedAt).orElse(room.getCreatedAt());
        String lastMessageTime = lastMsgOpt.map(m -> formatTime(m.getCreatedAt())).orElse("");
        String lastMessageIso = activityTime != null ? activityTime.toString() : "";

        return new ChatRoomVO(
                room.getId(),
                displayName,
                room.getRoomType(),
                room.getCreatorId(),
                canDelete,
                memberVOs.size(),
                memberVOs,
                lastMessage,
                lastMessageType,
                lastMessageTime,
                lastMessageIso
        );
    }

    private ChatRoomMessageVO toMessageVO(ChatMessageEntity entity) {
        LocalDateTime createdAt = entity.getCreatedAt() != null ? entity.getCreatedAt() : LocalDateTime.now();
        return new ChatRoomMessageVO(
                entity.getId(),
                entity.getRoomId(),
                entity.getSenderId(),
                entity.getSenderName(),
                entity.getMessageType(),
                entity.getContent(),
                createdAt.toString(),
                formatTime(createdAt)
        );
    }

    private void saveAndBroadcastSystemMessage(Long roomId, String content) {
        ChatMessageEntity saved = chatMessageRepository.save(ChatMessageEntity.builder()
                .roomId(roomId)
                .senderId("SYSTEM")
                .senderName("시스템")
                .messageType(MSG_TYPE_SYSTEM)
                .content(content)
                .build());
        messagingTemplate.convertAndSend("/topic/room/" + roomId, toMessageVO(saved));
    }

    private void notifyUsersRoomEvent(List<String> userIds, String event, Long roomId, ChatRoomMessageVO message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("event", event);
        payload.put("roomId", roomId);
        if (message != null) {
            payload.put("message", message);
        }
        for (String userId : userIds) {
            if (userId != null && !userId.isBlank()) {
                messagingTemplate.convertAndSend("/topic/user/" + userId + "/rooms", payload);
            }
        }
    }

    private boolean addMemberIfAbsent(Long roomId, String userId) {
        if (chatRoomMemberRepository.existsByRoomIdAndUserId(roomId, userId)) {
            return false;
        }
        chatRoomMemberRepository.save(ChatRoomMember.builder()
                .roomId(roomId)
                .userId(userId)
                .build());
        return true;
    }

    private void ensureMembershipOrThrow(ChatRoom room, UserVO user) {
        if (chatRoomMemberRepository.existsByRoomIdAndUserId(room.getId(), user.getUserId())) {
            return;
        }
        // 기본 방(전사 라운지 / 본인 부서방)이면 자동 합류 허용
        if (ROOM_TYPE_PUBLIC.equals(room.getRoomType())) {
            addMemberIfAbsent(room.getId(), user.getUserId());
            return;
        }
        if (ROOM_TYPE_DEPARTMENT.equals(room.getRoomType())) {
            String expectedKey = "DEPT:" + sanitizeDepartment(user.getDepartment());
            if (expectedKey.equals(room.getRoomKey())) {
                addMemberIfAbsent(room.getId(), user.getUserId());
                return;
            }
        }
        throw new BusinessException(ErrorCode.FORBIDDEN, "해당 채팅방에 접근할 권한이 없습니다.");
    }

    private ChatRoom findRoomOrThrow(Long roomId) {
        return chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "채팅방을 찾을 수 없습니다."));
    }

    private void requireUser(UserVO user) {
        if (user == null || user.getUserId() == null || user.getUserId().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
    }

    private Map<String, Member> loadActiveMemberMap() {
        return memberRepository.findAllByDeleteFlagOrderBySeqAsc(0).stream()
                .collect(Collectors.toMap(Member::getUserId, Function.identity(), (a, b) -> a));
    }

    private String resolveDisplayName(UserVO user, Map<String, Member> memberMap) {
        if (user.getUserName() != null && !user.getUserName().isBlank()) {
            return user.getUserName();
        }
        Member m = memberMap.get(user.getUserId());
        return m != null ? m.getUserName() : user.getUserId();
    }

    private boolean isDefaultRoom(ChatRoom room) {
        return ROOM_TYPE_PUBLIC.equals(room.getRoomType()) || ROOM_TYPE_DEPARTMENT.equals(room.getRoomType());
    }

    private boolean isAdmin(UserVO user) {
        return user != null && ("admin".equals(user.getUserId()) || "관리자".equals(user.getPosition()));
    }

    private String sanitizeDepartment(String department) {
        if (department == null) {
            return "";
        }
        return department.replace("/", "").trim();
    }

    private String buildDirectRoomKey(String userA, String userB) {
        return userA.compareTo(userB) <= 0
                ? "DM:" + userA + ":" + userB
                : "DM:" + userB + ":" + userA;
    }

    private String buildDefaultGroupName(String creatorName, List<Member> targets) {
        List<String> names = new ArrayList<>();
        names.add(creatorName);
        for (Member target : targets) {
            names.add(target.getUserName());
        }
        return formatMemberNames(names);
    }

    private String formatMemberNames(List<String> names) {
        if (names.isEmpty()) {
            return "새 그룹 채팅방";
        }
        if (names.size() <= 3) {
            return String.join(", ", names);
        }
        return String.join(", ", names.subList(0, 3)) + " 외 " + (names.size() - 3) + "명";
    }

    private int roomTypeOrder(String roomType) {
        if (ROOM_TYPE_PUBLIC.equals(roomType)) return 0;
        if (ROOM_TYPE_DEPARTMENT.equals(roomType)) return 1;
        if (ROOM_TYPE_GROUP.equals(roomType)) return 2;
        return 3;
    }

    private String formatTime(LocalDateTime dateTime) {
        if (dateTime == null) {
            return "";
        }
        return dateTime.format(TIME_FORMATTER);
    }
}
