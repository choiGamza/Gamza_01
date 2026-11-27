package com.spring.chatting_room.controller;

import com.spring.chatting_room.dto.*;
import com.spring.chatting_room.service.ChatRoomService;
import com.spring.global.response.ApiResponse;
import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Tag(name = "ChatRoom", description = "멀티 채팅방 생성·초대·삭제 및 실시간 메시지 API")
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatRoomController {

    private final ChatRoomService chatRoomService;

    @Operation(summary = "내가 참여 중인 채팅방 목록 조회")
    @GetMapping("/rooms")
    public ApiResponse<List<ChatRoomVO>> getMyRooms(
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(chatRoomService.getMyRooms(user));
    }

    @Operation(summary = "신규 채팅방 생성 (1:1 DM 또는 그룹 채팅방)")
    @PostMapping("/rooms")
    public ApiResponse<ChatRoomVO> createRoom(
            @Valid @RequestBody ChatRoomCreateRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok("채팅방이 생성되었습니다.", chatRoomService.createRoom(request, user));
    }

    @Operation(summary = "특정 채팅방의 최근 메시지 목록 조회")
    @GetMapping("/rooms/{roomId}/messages")
    public ApiResponse<List<ChatRoomMessageVO>> getMessages(
            @PathVariable("roomId") Long roomId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(chatRoomService.getMessages(roomId, user));
    }

    @Operation(summary = "특정 채팅방에 메시지/스티커 전송 (REST)")
    @PostMapping("/rooms/{roomId}/messages")
    public ApiResponse<ChatRoomMessageVO> sendMessage(
            @PathVariable("roomId") Long roomId,
            @Valid @RequestBody ChatMessageSendRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        String senderId = user != null ? user.getUserId() : null;
        String senderName = user != null ? user.getUserName() : null;
        ChatRoomMessageVO saved = chatRoomService.sendMessage(
                roomId, senderId, senderName, request.type(), request.content());
        return ApiResponse.ok(saved);
    }

    @Operation(summary = "특정 채팅방에 이미지 전송 (멀티파트 업로드 + 실시간 브로드캐스트)")
    @PostMapping(value = "/rooms/{roomId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ChatRoomMessageVO> sendImageMessage(
            @PathVariable("roomId") Long roomId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(value = "caption", required = false) String caption,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(chatRoomService.sendImageMessage(roomId, file, caption, user));
    }

    @Operation(summary = "기존 채팅방에 멤버 초대")
    @PostMapping("/rooms/{roomId}/members")
    public ApiResponse<ChatRoomVO> inviteMembers(
            @PathVariable("roomId") Long roomId,
            @Valid @RequestBody ChatRoomInviteRequest request,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        return ApiResponse.ok(
                "멤버를 초대했습니다.",
                chatRoomService.inviteMembers(roomId, request.memberIds(), user));
    }

    @Operation(summary = "채팅방 나가기 (기본 전사/부서방 제외)")
    @DeleteMapping("/rooms/{roomId}/leave")
    public ApiResponse<Void> leaveRoom(
            @PathVariable("roomId") Long roomId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        chatRoomService.leaveRoom(roomId, user);
        return ApiResponse.okMessage("채팅방에서 나갔습니다.");
    }

    @Operation(summary = "채팅방 삭제 (개설자 또는 관리자, 기본 전사/부서방 제외)")
    @DeleteMapping("/rooms/{roomId}")
    public ApiResponse<Void> deleteRoom(
            @PathVariable("roomId") Long roomId,
            @AuthenticationPrincipal SessionUserPrincipal principal,
            HttpSession session) {
        UserVO user = SecuritySessionHelper.resolveUser(principal, session);
        chatRoomService.deleteRoom(roomId, user);
        return ApiResponse.okMessage("채팅방이 삭제되었습니다.");
    }
}
