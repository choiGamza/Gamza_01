package com.spring.domain.repository;

import com.spring.domain.entity.ChatRoomMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatRoomMemberRepository extends JpaRepository<ChatRoomMember, Long> {

    List<ChatRoomMember> findByUserId(String userId);

    List<ChatRoomMember> findByRoomIdOrderByJoinedAtAsc(Long roomId);

    boolean existsByRoomIdAndUserId(Long roomId, String userId);

    void deleteByRoomIdAndUserId(Long roomId, String userId);

    void deleteByRoomId(Long roomId);
}
