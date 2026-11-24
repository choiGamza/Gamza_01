package com.spring.domain.repository;

import com.spring.domain.entity.ProjectFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectFileRepository extends JpaRepository<ProjectFile, Long> {

    List<ProjectFile> findByProjectNumberOrderBySeqAsc(Integer projectNumber);

    void deleteByProjectNumber(Integer projectNumber);
}
