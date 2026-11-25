package com.spring.task;

import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.task.dto.*;
import com.spring.vo.TaskVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@Tag(name = "Task", description = "개인 업무일지(스티커 메모) 및 팀 프로젝트 일정 관리 API")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    /* ==================== 개인 업무 (스티커 메모) ==================== */

    @Operation(summary = "내 개인 업무(스티커 메모) 목록 조회")
    @GetMapping("/tasks/me")
    public Map<String, Object> myTasks(@AuthenticationPrincipal SessionUserPrincipal principal,
                                       HttpSession session) {
        return Map.of("data", taskService.getMyTasks(SecuritySessionHelper.resolveUser(principal, session)));
    }

    @Operation(summary = "개인 업무(스티커 메모) 등록")
    @PostMapping("/tasks")
    public Map<String, Object> createTask(@Valid @RequestBody TaskContentRequest req,
                                          @AuthenticationPrincipal SessionUserPrincipal principal,
                                          HttpSession session) {
        TaskVO created = taskService.createTask(req, SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", created);
        return result;
    }

    @Operation(summary = "개인 업무(스티커 메모) 내용 · 위치 · 크기 · 색상 수정")
    @PutMapping("/tasks/{bid}")
    public Map<String, Object> updateTask(@PathVariable("bid") int bid,
                                          @Valid @RequestBody TaskUpdateRequest req,
                                          @AuthenticationPrincipal SessionUserPrincipal principal,
                                          HttpSession session) {
        TaskVO updated = taskService.updateTask(bid, req, SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", updated);
        return result;
    }

    @Operation(summary = "개인 업무(스티커 메모) 삭제")
    @DeleteMapping("/tasks/{bid}")
    public Map<String, Object> deleteTask(@PathVariable("bid") int bid,
                                          @AuthenticationPrincipal SessionUserPrincipal principal,
                                          HttpSession session) {
        taskService.deleteTask(bid, SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    /* ==================== 팀 프로젝트 ==================== */

    @Operation(summary = "내 참여 팀 프로젝트 목록 조회")
    @GetMapping("/projects/me")
    public Map<String, Object> myProjects(@AuthenticationPrincipal SessionUserPrincipal principal,
                                          HttpSession session) {
        return Map.of("data", taskService.getMyProjects(SecuritySessionHelper.resolveUser(principal, session)));
    }

    @Operation(summary = "팀 프로젝트 상세 조회 (업무 분류/세부 업무/첨부파일)")
    @GetMapping("/projects/{number}")
    public Map<String, Object> projectDetail(@PathVariable("number") int number,
                                             @AuthenticationPrincipal SessionUserPrincipal principal,
                                             HttpSession session) {
        return taskService.getProjectDetail(number, SecuritySessionHelper.resolveUser(principal, session));
    }

    @Operation(summary = "팀 프로젝트 생성")
    @PostMapping("/projects")
    public Map<String, Object> createProject(@Valid @RequestBody ProjectCreateRequest req,
                                             @AuthenticationPrincipal SessionUserPrincipal principal,
                                             HttpSession session) {
        int projectNumber = taskService.createProject(
                req.title(), req.members(), SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("number", projectNumber);
        return result;
    }

    @Operation(summary = "프로젝트 업무 분류 추가")
    @PostMapping("/projects/{number}/tasks")
    public Map<String, Object> addProjectTask(@PathVariable("number") int number,
                                              @Valid @RequestBody ProjectTaskCreateRequest req,
                                              @AuthenticationPrincipal SessionUserPrincipal principal,
                                              HttpSession session) {
        taskService.addProjectTask(number, req.task(), SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "프로젝트 세부 업무 추가")
    @PostMapping("/projects/{number}/details")
    public Map<String, Object> addProjectDetail(@PathVariable("number") int number,
                                                @Valid @RequestBody ProjectDetailCreateRequest req,
                                                @AuthenticationPrincipal SessionUserPrincipal principal,
                                                HttpSession session) {
        taskService.addProjectTaskDetail(
                number, req.task(), req.taskdetail(), SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }

    @Operation(summary = "프로젝트 세부 업무 진행 상태 변경")
    @PutMapping("/projects/{number}/details/progress")
    public Map<String, Object> updateDetailProgress(@PathVariable("number") int number,
                                                    @Valid @RequestBody ProjectDetailProgressRequest req,
                                                    @AuthenticationPrincipal SessionUserPrincipal principal,
                                                    HttpSession session) {
        int progress = taskService.updateDetailProgress(
                number, req, SecuritySessionHelper.resolveUser(principal, session));
        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("progress", progress);
        return result;
    }

    @Operation(summary = "팀 프로젝트 삭제")
    @DeleteMapping("/projects/{number}")
    public Map<String, Object> deleteProject(@PathVariable("number") int number,
                                             @AuthenticationPrincipal SessionUserPrincipal principal,
                                             HttpSession session) {
        taskService.deleteProject(number, SecuritySessionHelper.resolveUser(principal, session));
        return Map.of("Success", "true");
    }
}
