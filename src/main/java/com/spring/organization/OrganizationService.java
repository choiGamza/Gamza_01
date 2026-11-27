package com.spring.organization;

import com.spring.domain.entity.Department;
import com.spring.domain.entity.Member;
import com.spring.domain.repository.DepartmentRepository;
import com.spring.domain.repository.MemberRepository;
import com.spring.global.error.BusinessException;
import com.spring.global.error.ErrorCode;
import com.spring.organization.dto.MemberRegisterRequest;
import com.spring.organization.dto.MemberRoleUpdateRequest;
import com.spring.organization.dto.MyProfileUpdateRequest;
import com.spring.vo.DepartmentVO;
import com.spring.vo.UserVO;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OrganizationService {

    private final DepartmentRepository departmentRepository;
    private final MemberRepository memberRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<DepartmentVO> getDepartments() {
        return departmentRepository.findAllByOrderByDepartmentAsc()
                .stream().map(Department::toVO).toList();
    }

    @Transactional
    public void addDepartment(String department) {
        if (isBlank(department)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "부서명을 입력해 주세요.");
        }
        String name = department.trim();
        if (departmentRepository.existsById(name)) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 존재하는 부서입니다.");
        }
        departmentRepository.save(Department.builder()
                .department(name)
                .totalnum(0)
                .build());
    }

    @Transactional
    public void deleteDepartment(String department) {
        if (isBlank(department)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "삭제할 부서명이 올바르지 않습니다.");
        }
        Department target = departmentRepository.findById(department.trim()).orElse(null);
        if (target == null || target.getTotalnum() > 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "소속 인원이 남아 있거나 존재하지 않는 부서입니다.");
        }
        departmentRepository.delete(target);
    }

    @Transactional(readOnly = true)
    public List<UserVO> getMembers(String department) {
        List<Member> members = isBlank(department)
                ? memberRepository.findAllByDeleteFlagOrderBySeqAsc(0)
                : memberRepository.findAllByDepartmentAndDeleteFlagOrderBySeqAsc(department.trim(), 0);
        return members.stream().map(m -> m.toVO(false)).toList();
    }

    @Transactional(readOnly = true)
    public UserVO getMember(String userId) {
        if (isBlank(userId)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "조회할 사용자 아이디가 필요합니다.");
        }
        Member member = memberRepository.findByUserIdAndDeleteFlag(userId.trim(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 사용자입니다."));
        return member.toVO(false);
    }

    @Transactional
    public void registerMember(MemberRegisterRequest req) {
        if (req == null || isBlank(req.userId()) || isBlank(req.userPw()) || isBlank(req.userName())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "아이디, 비밀번호, 이름은 필수 입력입니다.");
        }
        String userId = req.userId().trim();
        if (memberRepository.existsByUserId(userId)) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 사용 중인 아이디입니다.");
        }
        String dept = isBlank(req.department()) ? "미지정" : req.department().trim();
        String position = isBlank(req.position()) ? "사원" : req.position().trim();

        memberRepository.save(Member.builder()
                .userId(userId)
                .userPw(passwordEncoder.encode(req.userPw()))
                .userName(req.userName().trim())
                .department(dept)
                .position(position)
                .sex(req.sex())
                .registernum(req.registernum())
                .phonenum(req.phonenum())
                .address(req.address())
                .email(req.email())
                .profileimg("false")
                .deleteFlag(0)
                .build());

        departmentRepository.findById(dept).ifPresent(Department::incrementCount);
    }

    @Transactional
    public void updateMemberRole(String userId, String newDepartment, String newPosition) {
        updateMember(userId, new MemberRoleUpdateRequest(
                newDepartment, newPosition, null, null, null, null, null, null, null
        ));
    }

    @Transactional
    public UserVO updateMember(String userId, MemberRoleUpdateRequest req) {
        if (isBlank(userId) || req == null || isBlank(req.department()) || isBlank(req.position())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "사용자 ID, 부서, 직급을 모두 입력해 주세요.");
        }
        if (req.userName() != null && req.userName().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "이름을 입력해 주세요.");
        }
        String encodedPw = null;
        if (req.userPw() != null && !req.userPw().isBlank()) {
            String rawPw = req.userPw().trim();
            if (rawPw.length() < 4) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "비밀번호는 4자 이상 입력해 주세요.");
            }
            encodedPw = passwordEncoder.encode(rawPw);
        }

        Member existing = memberRepository.findByUserIdAndDeleteFlag(userId.trim(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 사용자입니다."));

        String oldDept = existing.getDepartment();
        String targetDept = req.department().trim();
        existing.updateByAdmin(
                req.userName(),
                targetDept,
                req.position().trim(),
                req.sex(),
                req.registernum(),
                req.phonenum(),
                req.address(),
                req.email(),
                encodedPw
        );

        if (oldDept == null || !oldDept.equals(targetDept)) {
            if (!isBlank(oldDept)) {
                departmentRepository.findById(oldDept).ifPresent(Department::decrementCount);
            }
            departmentRepository.findById(targetDept).ifPresent(Department::incrementCount);
        }

        return existing.toVO(false);
    }

    @Transactional
    public void deleteMember(String userId) {
        if (isBlank(userId)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "삭제할 사용자 아이디가 필요합니다.");
        }
        if ("admin".equalsIgnoreCase(userId.trim())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "기본 관리자 계정은 삭제할 수 없습니다.");
        }
        Member existing = memberRepository.findByUserIdAndDeleteFlag(userId.trim(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 사용자입니다."));

        existing.softDelete();
        if (!isBlank(existing.getDepartment())) {
            departmentRepository.findById(existing.getDepartment()).ifPresent(Department::decrementCount);
        }
    }

    @Transactional
    public UserVO updateMyProfile(UserVO sessionUser, MyProfileUpdateRequest req) {
        if (sessionUser == null || isBlank(sessionUser.getUserId())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        Member member = memberRepository.findByUserIdAndDeleteFlag(sessionUser.getUserId(), 0)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "존재하지 않는 사용자입니다."));

        String encodedPw = null;
        if (req != null && !isBlank(req.userPw())) {
            String rawPw = req.userPw().trim();
            if (rawPw.length() < 4) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "비밀번호는 4자 이상 입력해 주세요.");
            }
            encodedPw = passwordEncoder.encode(rawPw);
        }
        String phonenum = req != null ? req.phonenum() : member.getPhonenum();
        String address = req != null ? req.address() : member.getAddress();
        String email = req != null ? req.email() : member.getEmail();

        member.updateProfile(encodedPw, phonenum, address, email);

        UserVO updated = member.toVO(false);
        return updated;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
