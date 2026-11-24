package com.spring.notice;

import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.notice.dto.NoticeReplyCreateRequest;
import com.spring.notice.dto.NoticeReplyDeleteRequest;
import com.spring.notice.dto.NoticeSaveRequest;
import com.spring.notice.dto.NoticeSearchRequest;
import com.spring.vo.NoticeReplyVO;
import com.spring.vo.NoticeVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@Tag(name = "Notice", description = "공지사항 및 게시판 CRUD · 댓글 API")
@RestController
@RequestMapping("/notice")
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeService noticeService;

    @Operation(summary = "게시글 목록 검색 및 페이징 조회")
    @PostMapping("/noticeLoad")
    public Map<String, Object> notice(@RequestBody(required = false) NoticeSearchRequest params) {
        if (params == null) {
            return noticeService.notice();
        }
        int page = params.page() != null ? params.page() : 1;
        int size = params.size() != null ? params.size() : 10;
        return noticeService.getNoticeList(params.searchType(), params.keyword(), page, size);
    }

    @Operation(summary = "홈 화면용 최근 공지/게시글 조회")
    @GetMapping("/recent")
    public Map<String, Object> recent() {
        return noticeService.getRecentForHome();
    }

    @Operation(summary = "게시글 상세 및 댓글 조회")
    @GetMapping("/{bid}")
    public Map<String, Object> detail(@PathVariable("bid") int bid) {
        return noticeService.getNoticeDetail(bid);
    }

    @Operation(summary = "게시글 등록")
    @PostMapping("/create")
    public Map<String, Object> create(@Valid @RequestBody NoticeSaveRequest req,
                                      @AuthenticationPrincipal SessionUserPrincipal principal,
                                      HttpSession session) {
        NoticeVO created = noticeService.createNotice(req, SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", created);
        return result;
    }

    @Operation(summary = "게시글 수정")
    @PutMapping("/{bid}")
    public Map<String, Object> update(@PathVariable("bid") int bid,
                                      @Valid @RequestBody NoticeSaveRequest req,
                                      @AuthenticationPrincipal SessionUserPrincipal principal,
                                      HttpSession session) {
        noticeService.updateNotice(bid, req, SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "게시글 삭제")
    @DeleteMapping("/{bid}")
    public Map<String, Object> delete(@PathVariable("bid") int bid,
                                      @AuthenticationPrincipal SessionUserPrincipal principal,
                                      HttpSession session) {
        noticeService.deleteNotice(bid, SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "댓글 등록")
    @PostMapping("/{bid}/replies")
    public Map<String, Object> addReply(@PathVariable("bid") int bid,
                                        @Valid @RequestBody NoticeReplyCreateRequest req,
                                        @AuthenticationPrincipal SessionUserPrincipal principal,
                                        HttpSession session) {
        NoticeReplyVO reply = noticeService.addReply(
                bid, req.replycontent(), SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", reply);
        return result;
    }

    @Operation(summary = "댓글 삭제")
    @DeleteMapping("/{bid}/replies")
    public Map<String, Object> deleteReply(@PathVariable("bid") int bid,
                                           @Valid @RequestBody NoticeReplyDeleteRequest req,
                                           @AuthenticationPrincipal SessionUserPrincipal principal,
                                           HttpSession session) {
        noticeService.deleteReply(
                bid, req.replyid(), req.replycontent(), SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }
}
