package com.spring.domain.repository;

import com.spring.domain.entity.ApprovalLine;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ApprovalLineRepository extends JpaRepository<ApprovalLine, Long> {

    List<ApprovalLine> findByDocumentIdOrderByStepOrderAsc(Long documentId);

    List<ApprovalLine> findByDocumentIdInOrderByDocumentIdAscStepOrderAsc(Collection<Long> documentIds);

    List<ApprovalLine> findByApproverId(String approverId);

    Optional<ApprovalLine> findByDocumentIdAndStepOrder(Long documentId, int stepOrder);

    boolean existsByDocumentIdAndApproverId(Long documentId, String approverId);

    void deleteByDocumentId(Long documentId);
}
