package com.spring.domain.repository;

import com.spring.domain.entity.ProjectTask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectTaskRepository extends JpaRepository<ProjectTask, Long> {

    List<ProjectTask> findByProjectNumberOrderBySeqAsc(Integer projectNumber);

    boolean existsByProjectNumberAndTask(Integer projectNumber, String task);

    void deleteByProjectNumber(Integer projectNumber);
}
