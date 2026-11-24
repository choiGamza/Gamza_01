package com.spring.domain.repository;

import com.spring.domain.entity.ProjectMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

    List<ProjectMember> findByUserIdOrderByProjectNumberDesc(String userId);

    List<ProjectMember> findByProjectNumber(Integer projectNumber);

    boolean existsByProjectNumberAndUserId(Integer projectNumber, String userId);

    @Query("SELECT COALESCE(MAX(p.projectNumber), 0) FROM ProjectMember p")
    Integer findMaxProjectNumber();

    void deleteByProjectNumber(Integer projectNumber);
}
