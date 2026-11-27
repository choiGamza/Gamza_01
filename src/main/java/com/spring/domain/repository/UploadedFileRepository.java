package com.spring.domain.repository;

import com.spring.domain.entity.UploadedFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UploadedFileRepository extends JpaRepository<UploadedFile, Long> {

    List<UploadedFile> findByTargetTypeAndTargetIdOrderByIdAsc(String targetType, String targetId);

    void deleteByTargetTypeAndTargetId(String targetType, String targetId);
}
