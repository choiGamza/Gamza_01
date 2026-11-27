package com.spring.domain.repository;

import com.spring.domain.entity.ApprovalDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApprovalDocumentRepository extends JpaRepository<ApprovalDocument, Long> {

    List<ApprovalDocument> findAllByOrderByIdDesc();

    List<ApprovalDocument> findByDrafterIdOrderByIdDesc(String drafterId);
}
