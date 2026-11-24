package com.spring.domain.repository;

import com.spring.domain.entity.ProjectTaskDetail;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectTaskDetailRepository extends JpaRepository<ProjectTaskDetail, Long> {

    List<ProjectTaskDetail> findByProjectNumberOrderBySeqAsc(Integer projectNumber);

    boolean existsByProjectNumberAndTaskAndTaskdetail(Integer projectNumber, String task, String taskdetail);

    List<ProjectTaskDetail> findByProjectNumberAndTaskAndTaskdetail(
            Integer projectNumber, String task, String taskdetail);

    long countByProjectNumber(Integer projectNumber);

    long countByProjectNumberAndProgress(Integer projectNumber, String progress);

    void deleteByProjectNumber(Integer projectNumber);
}
