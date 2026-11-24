package com.spring.domain.repository;

import com.spring.domain.entity.Member;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Integer> {

    Optional<Member> findByUserIdAndDeleteFlag(String userId, int deleteFlag);

    Optional<Member> findByUserIdAndUserNameAndEmailAndDeleteFlag(
            String userId, String userName, String email, int deleteFlag);

    boolean existsByUserId(String userId);

    List<Member> findAllByDeleteFlagOrderBySeqAsc(int deleteFlag);

    List<Member> findAllByDepartmentAndDeleteFlagOrderBySeqAsc(String department, int deleteFlag);
}
