package com.spring.domain.repository;

import com.spring.domain.entity.ChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {

    List<ChatMessageEntity> findTop100ByRoomIdOrderByIdDesc(Long roomId);

    Optional<ChatMessageEntity> findTop1ByRoomIdOrderByIdDesc(Long roomId);

    void deleteByRoomId(Long roomId);
}
