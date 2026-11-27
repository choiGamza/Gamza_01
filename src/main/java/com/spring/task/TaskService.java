package com.spring.task;

import com.spring.domain.entity.*;
import com.spring.domain.repository.*;
import com.spring.file.service.FileStorageService;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.notification.service.NotificationService;
import com.spring.task.dto.ProjectDetailProgressRequest;
import com.spring.task.dto.TaskContentRequest;
import com.spring.task.dto.TaskUpdateRequest;
import com.spring.vo.ProjectTaskDetailVO;
import com.spring.vo.ProjectVO;
import com.spring.vo.TaskVO;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final PersonalTaskRepository personalTaskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectTaskRepository projectTaskRepository;
    private final ProjectTaskDetailRepository projectTaskDetailRepository;
    private final ProjectFileRepository projectFileRepository;
    private final NotificationService notificationService;
    private final FileStorageService fileStorageService;

    /* ==================== 개인 업무 (스티커 메모) ==================== */

    @Transactional(readOnly = true)
    public List<TaskVO> getMyTasks(UserVO sessionUser) {
        requireLogin(sessionUser);
        return personalTaskRepository.findByUserIdOrderByBidDesc(sessionUser.getUserId())
                .stream().map(PersonalTask::toVO).toList();
    }

    @Transactional
    public TaskVO createTask(TaskContentRequest req, UserVO sessionUser) {
        requireLogin(sessionUser);
        if (req == null || isBlank(req.task())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "업무 내용을 입력해 주세요.");
        }
        PersonalTask saved = personalTaskRepository.save(PersonalTask.builder()
                .userId(sessionUser.getUserId())
                .task(req.task().trim())
                .color(PersonalTask.normalizeColor(req.color()))
                .posX(req.posX() != null ? req.posX() : PersonalTask.DEFAULT_POS_X)
                .posY(req.posY() != null ? req.posY() : PersonalTask.DEFAULT_POS_Y)
                .width(req.width() != null ? req.width() : PersonalTask.DEFAULT_WIDTH)
                .height(req.height() != null ? req.height() : PersonalTask.DEFAULT_HEIGHT)
                .zIndex(req.zIndex() != null ? req.zIndex() : PersonalTask.DEFAULT_Z_INDEX)
                .build());
        return saved.toVO();
    }

    @Transactional
    public TaskVO updateTask(int bid, TaskUpdateRequest req, UserVO sessionUser) {
        requireLogin(sessionUser);
        if (req == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "수정할 정보가 없습니다.");
        }
        boolean hasLayoutChange = req.color() != null || req.posX() != null || req.posY() != null
                || req.width() != null || req.height() != null || req.zIndex() != null;
        if (req.task() == null && !hasLayoutChange) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "수정할 업무 내용 또는 스티커 속성을 입력해 주세요.");
        }
        if (req.task() != null && req.task().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "수정할 업무 내용을 입력해 주세요.");
        }

        PersonalTask task = personalTaskRepository.findByBidAndUserId(bid, sessionUser.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "수정할 업무가 없거나 권한이 없습니다."));

        task.updateSticky(
                req.task() != null ? req.task().trim() : null,
                req.color(),
                req.posX(),
                req.posY(),
                req.width(),
                req.height(),
                req.zIndex()
        );
        return task.toVO();
    }

    @Transactional
    public void deleteTask(int bid, UserVO sessionUser) {
        requireLogin(sessionUser);
        PersonalTask task = personalTaskRepository.findByBidAndUserId(bid, sessionUser.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "삭제할 업무가 없거나 권한이 없습니다."));
        personalTaskRepository.delete(task);
    }

    /* ==================== 팀 프로젝트 ==================== */

    @Transactional(readOnly = true)
    public List<ProjectVO> getMyProjects(UserVO sessionUser) {
        requireLogin(sessionUser);
        return projectMemberRepository.findByUserIdOrderByProjectNumberDesc(sessionUser.getUserId())
                .stream().map(ProjectMember::toVO).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProjectDetail(int number, UserVO sessionUser) {
        requireProjectAccess(number, sessionUser);

        List<String> tasks = projectTaskRepository.findByProjectNumberOrderBySeqAsc(number)
                .stream().map(ProjectTask::getTask).toList();
        List<ProjectTaskDetailVO> details = projectTaskDetailRepository.findByProjectNumberOrderBySeqAsc(number)
                .stream().map(ProjectTaskDetail::toVO).toList();
        List<String> files = projectFileRepository.findByProjectNumberOrderBySeqAsc(number)
                .stream().map(ProjectFile::getProjectname).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("number", number);
        result.put("tasks", tasks);
        result.put("details", details);
        result.put("files", files);
        return result;
    }

    @Transactional
    public int createProject(String title, List<String> memberIds, UserVO sessionUser) {
        requireLogin(sessionUser);
        if (isBlank(title)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "프로젝트 제목을 입력해 주세요.");
        }
        Integer maxNo = projectMemberRepository.findMaxProjectNumber();
        int nextNumber = (maxNo != null ? maxNo : 0) + 1;

        Set<String> uniqueMembers = new LinkedHashSet<>();
        uniqueMembers.add(sessionUser.getUserId());
        if (memberIds != null) {
            for (String m : memberIds) {
                if (!isBlank(m)) {
                    uniqueMembers.add(m.trim());
                }
            }
        }
        String trimmedTitle = title.trim();
        for (String memberId : uniqueMembers) {
            projectMemberRepository.save(ProjectMember.builder()
                    .projectNumber(nextNumber)
                    .title(trimmedTitle)
                    .userId(memberId)
                    .progress(0)
                    .sucess(0)
                    .totalprogress(0)
                    .important(0)
                    .build());
        }

        String creatorName = !isBlank(sessionUser.getUserName())
                ? sessionUser.getUserName()
                : sessionUser.getUserId();
        notificationService.notifyUsers(
                uniqueMembers,
                sessionUser.getUserId(),
                NotificationService.TYPE_PROJECT,
                "새 팀 프로젝트 배정",
                creatorName + "님이 '" + trimmedTitle + "' 프로젝트에 참여 멤버로 배정했습니다.",
                "/userTeamSchedule"
        );

        return nextNumber;
    }

    @Transactional
    public void addProjectTask(int number, String taskName, UserVO sessionUser) {
        requireProjectAccess(number, sessionUser);
        if (isBlank(taskName)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "업무 분류명을 입력해 주세요.");
        }
        if (projectTaskRepository.existsByProjectNumberAndTask(number, taskName.trim())) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 등록된 업무 분류입니다.");
        }
        projectTaskRepository.save(ProjectTask.builder()
                .projectNumber(number)
                .task(taskName.trim())
                .build());
    }

    @Transactional
    public void addProjectTaskDetail(int number, String taskName, String taskDetail, UserVO sessionUser) {
        requireProjectAccess(number, sessionUser);
        if (isBlank(taskName) || isBlank(taskDetail)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "업무 분류와 세부 내용을 모두 입력해 주세요.");
        }
        if (projectTaskDetailRepository.existsByProjectNumberAndTaskAndTaskdetail(
                number, taskName.trim(), taskDetail.trim())) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 등록된 세부 업무입니다.");
        }
        projectTaskDetailRepository.save(ProjectTaskDetail.builder()
                .projectNumber(number)
                .task(taskName.trim())
                .taskdetail(taskDetail.trim())
                .progress("process")
                .build());
        recalculateProgress(number);
    }

    @Transactional
    public int updateDetailProgress(int number, ProjectDetailProgressRequest req, UserVO sessionUser) {
        requireProjectAccess(number, sessionUser);
        if (req == null || isBlank(req.task()) || isBlank(req.taskdetail()) || isBlank(req.progress())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "업무 분류, 세부 내용, 진행 상태는 필수입니다.");
        }
        String normalized = "complete".equalsIgnoreCase(req.progress().trim()) ? "complete" : "process";
        List<ProjectTaskDetail> details = projectTaskDetailRepository.findByProjectNumberAndTaskAndTaskdetail(
                number, req.task().trim(), req.taskdetail().trim());
        details.forEach(d -> d.updateProgress(normalized));
        return recalculateProgress(number);
    }

    @Transactional
    public void deleteProject(int number, UserVO sessionUser) {
        requireProjectAccess(number, sessionUser);
        projectTaskDetailRepository.deleteByProjectNumber(number);
        projectTaskRepository.deleteByProjectNumber(number);
        projectFileRepository.deleteByProjectNumber(number);
        fileStorageService.deleteAllByTarget(FileStorageService.TARGET_PROJECT, String.valueOf(number));
        projectMemberRepository.deleteByProjectNumber(number);
    }

    private int recalculateProgress(int number) {
        int total = (int) projectTaskDetailRepository.countByProjectNumber(number);
        int done = (int) projectTaskDetailRepository.countByProjectNumberAndProgress(number, "complete");
        int percent = (total == 0) ? 0 : (int) Math.round((done * 100.0) / total);

        List<ProjectMember> members = projectMemberRepository.findByProjectNumber(number);
        members.forEach(m -> m.updateProgress(percent, done, total));
        return percent;
    }

    private void requireProjectAccess(int number, UserVO sessionUser) {
        requireLogin(sessionUser);
        if ("admin".equalsIgnoreCase(sessionUser.getUserId())) {
            return;
        }
        if (!projectMemberRepository.existsByProjectNumberAndUserId(number, sessionUser.getUserId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "해당 프로젝트에 참여 중인 구성원만 접근할 수 있습니다.");
        }
    }

    private void requireLogin(UserVO sessionUser) {
        if (sessionUser == null || isBlank(sessionUser.getUserId())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
