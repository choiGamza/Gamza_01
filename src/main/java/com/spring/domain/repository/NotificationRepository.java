package com.spring.domain.repository;

import com.spring.domain.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop40ByRecipientIdOrderByIdDesc(String recipientId);

    long countByRecipientIdAndIsReadFalse(String recipientId);

    Optional<Notification> findByIdAndRecipientId(Long id, String recipientId);

    List<Notification> findByRecipientIdAndIsReadFalse(String recipientId);

    void deleteByRecipientId(String recipientId);
}
