package com.spring.domain.repository;

import com.spring.domain.entity.Notice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoticeRepository extends JpaRepository<Notice, Integer> {

    Page<Notice> findAllByOrderByImportantDescBidDesc(Pageable pageable);

    Page<Notice> findByTitleContainingIgnoreCaseOrderByImportantDescBidDesc(String keyword, Pageable pageable);

    Page<Notice> findByNameContainingIgnoreCaseOrderByImportantDescBidDesc(String keyword, Pageable pageable);

    List<Notice> findByImportantOrderByBidDesc(String important, Pageable pageable);
}
