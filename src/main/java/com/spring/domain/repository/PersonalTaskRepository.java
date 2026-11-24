package com.spring.domain.repository;

import com.spring.domain.entity.PersonalTask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PersonalTaskRepository extends JpaRepository<PersonalTask, Integer> {

    List<PersonalTask> findByUserIdOrderByBidDesc(String userId);

    Optional<PersonalTask> findByBidAndUserId(Integer bid, String userId);
}
