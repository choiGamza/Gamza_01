package com.spring.domain.repository;

import com.spring.domain.entity.ApprovalReference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ApprovalReferenceRepository extends JpaRepository<ApprovalReference, Long> {

    List<ApprovalReference> findByDocumentIdOrderByIdAsc(Long documentId);

    List<ApprovalReference> findByDocumentIdInOrderByDocumentIdAscIdAsc(Collection<Long> documentIds);

    boolean existsByDocumentIdAndReferrerId(Long documentId, String referrerId);

    void deleteByDocumentId(Long documentId);
}
