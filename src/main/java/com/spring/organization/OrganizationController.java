package com.spring.organization;

import com.spring.global.security.SecuritySessionHelper;
import com.spring.global.security.SessionUserPrincipal;
import com.spring.organization.dto.DepartmentCreateRequest;
import com.spring.organization.dto.MemberRegisterRequest;
import com.spring.organization.dto.MemberRoleUpdateRequest;
import com.spring.organization.dto.MyProfileUpdateRequest;
import com.spring.vo.UserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@Tag(name = "Organization", description = "부서 및 직원 조직관리 · 내 정보 수정 API")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class OrganizationController {

    private final OrganizationService organizationService;

    @Operation(summary = "부서 목록 조회")
    @GetMapping("/departments")
    public Map<String, Object> listDepartments() {
        return Map.of("data", organizationService.getDepartments());
    }

    @Operation(summary = "부서 추가 (관리자)")
    @PostMapping("/admin/departments")
    public Map<String, Object> addDepartment(@Valid @RequestBody DepartmentCreateRequest req) {
        organizationService.addDepartment(req.department());
        return Map.of("Success", "true");
    }

    @Operation(summary = "빈 부서 삭제 (관리자)")
    @DeleteMapping("/admin/departments/{department}")
    public Map<String, Object> deleteDepartment(@PathVariable("department") String department) {
        organizationService.deleteDepartment(department);
        return Map.of("Success", "true");
    }

    @Operation(summary = "직원 목록 조회 (부서 필터 지원)")
    @GetMapping("/members")
    public Map<String, Object> listMembers(@RequestParam(value = "department", required = false) String department) {
        return Map.of("data", organizationService.getMembers(department));
    }

    @Operation(summary = "특정 직원 상세 조회")
    @GetMapping("/members/{userId}")
    public Map<String, Object> getMember(@PathVariable("userId") String userId) {
        return Map.of("data", organizationService.getMember(userId));
    }

    @Operation(summary = "신규 직원 등록 (관리자)")
    @PostMapping("/admin/members")
    public Map<String, Object> registerMember(@Valid @RequestBody MemberRegisterRequest req) {
        organizationService.registerMember(req);
        return Map.of("Success", "true");
    }

    @Operation(summary = "직원 정보 수정 (부서/직급 및 개인정보, 관리자 전용)")
    @PutMapping("/admin/members/{userId}")
    public Map<String, Object> updateMemberRole(@PathVariable("userId") String userId,
                                                @Valid @RequestBody MemberRoleUpdateRequest req,
                                                @AuthenticationPrincipal SessionUserPrincipal principal,
                                                HttpSession session) {
        UserVO updated = organizationService.updateMember(userId, req);
        UserVO currentUser = SecuritySessionHelper.resolveUser(principal, session);
        if (currentUser != null && currentUser.getUserId() != null
                && currentUser.getUserId().equals(updated.getUserId())) {
            SecuritySessionHelper.authenticate(updated, session);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", updated);
        return result;
    }

    @Operation(summary = "직원 삭제(비활성화) (관리자)")
    @DeleteMapping("/admin/members/{userId}")
    public Map<String, Object> deleteMember(@PathVariable("userId") String userId) {
        organizationService.deleteMember(userId);
        return Map.of("Success", "true");
    }

    @Operation(summary = "내 프로필 정보 수정")
    @PutMapping("/members/me")
    public Map<String, Object> updateMyProfile(@RequestBody MyProfileUpdateRequest req,
                                               @AuthenticationPrincipal SessionUserPrincipal principal,
                                               HttpSession session) {
        UserVO sessionUser = SecuritySessionHelper.resolveUser(principal, session);
        UserVO updated = organizationService.updateMyProfile(sessionUser, req);
        SecuritySessionHelper.authenticate(updated, session);

        Map<String, Object> result = new HashMap<>();
        result.put("Success", "true");
        result.put("data", updated);
        return result;
    }
}
